# imgconv

Convert selected images and folders to PNG, JPEG, WebP, or AVIF. A Finder Quick Action calls a small CLI. The CLI talks to an encoder interface, so sharp can be replaced later without changing the Quick Action.

Node 24 runs the TypeScript directly. There is no compile step and no tsx. The code sticks to erasable syntax (`erasableSyntaxOnly`), which is the subset Node can strip.

## Convert

```bash
nvm use
npm install
node src/cli.ts convert --to avif photo.jpg
node src/cli.ts convert --to webp --preset smaller ./Album
```

| Flag | Meaning |
| --- | --- |
| `--to` | `png`, `jpeg` (or `jpg`), `webp`, or `avif` |
| `--preset` | `smaller`, `balanced` (default), or `best` |
| `--engine` | `sharp` (default) or `external` |
| `--out-dir` | Write into this directory instead of beside each source |
| `--overwrite` | Replace an existing result |
| `--keep-metadata` | Keep EXIF and other metadata, including GPS |

`photo.jpg` converted to AVIF becomes `photo.avif`. A same-format result becomes `photo.opt.jpg`, so the source is never the destination. Existing results are skipped unless `--overwrite` is set. Folders are walked recursively. Hidden files are skipped unless you pass the hidden file itself. ICC profiles stay. Other metadata is dropped unless `--keep-metadata` is set.

`~/.config/imgconv/config.json` can set the defaults:

```json
{ "preset": "balanced", "engine": "sharp" }
```

## Finder

On macOS, with Node 24 on your `PATH`:

```bash
bash macos/install.sh
```

The installer writes `~/.local/bin/imgconv` with the Node path it found, and copies `macos/convert-images.sh` to `~/.local/share/imgconv/`. Quick Actions do not see Homebrew or nvm, so the wrapper uses the absolute Node path from install time. Run the installer again after moving the repo or upgrading Node.

Add the Quick Action once in Automator:

1. Choose **New Document**, then **Quick Action**.
2. Set **Workflow receives current** to **files or folders** in **Finder**.
3. Add **Run Shell Script**. Set **Pass input** to **as arguments**.
4. Set the script to:

```bash
"$HOME/.local/share/imgconv/convert-images.sh" "$@"
```

5. Save. Automator stores it in `~/Library/Services`, and that save is what registers it with Finder.

In Finder, select images and/or folders, then right-click, **Quick Actions**, and choose the name you saved. Pick AVIF, WebP, JPEG, or PNG. The preset comes from config, or `balanced`. A notification shows the summary.

**Pass input** has to stay **as arguments**. **to stdin** leaves the script with no paths, so it reports that no files were selected. The **Run** button inside Automator has no Finder selection and fails the same way. macOS's built-in **Convert Image** action is separate and only offers JPEG, PNG, and HEIF.

## Engines

`sharp` is the default. It encodes all four formats through libvips.

`--engine external` runs one command per format from `~/.config/imgconv/engines.json` (override with `--engines` or `IMGCONV_ENGINES`). [engines.example.json](engines.example.json) is a starting point:

- JPEG: `cjpeg` (libjpeg-turbo). It reads PPM or BMP, not PNG or JPEG, so point `jpeg.command` at a build that accepts your files, or at another encoder.
- PNG: `oxipng`, lossless. It only reads PNG.
- WebP: `cwebp`.
- AVIF: `avifenc` with libaom. `{quality}` and `{speed}` come from the preset.

`{input}`, `{output}`, and `{preset}` are filled in too. The Quick Action does not know which encoder is behind the CLI.

Preset starting points for sharp:

- AVIF quality 50 / 60 / 70, effort 4 / 6 / 8, 4:2:0
- WebP quality 68 / 78 / 86, effort 6, smart subsample
- JPEG mozjpeg quality 70 / 80 / 88, progressive, trellis, optimized scans
- PNG lossless at balanced and best. `smaller` quantizes to a palette, so it is lossy

Up to two images are encoded at a time.

## Benchmark

`npm run bench` downloads the four Squoosh demo files (three raster images and the SVG icon), encodes the raster files with sharp and with whatever specialist CLIs are on `PATH`, and writes [bench/results.md](bench/results.md).

```bash
npm run bench
```

The SVG is the 13KB Squoosh icon. It is not a PNG, JPEG, WebP, or AVIF input, so the benchmark records it and does not encode it.

Installed tools are picked up automatically: `avifenc`, `cwebp`, `cjpeg` (with ImageMagick for the PPM decode), `jpegoptim` (JPEG sources only), `oxipng` (PNG sources only), ImageMagick, and `squoosh-cli` when that binary actually starts. [@frostoven/squoosh-cli](https://github.com/frostoven/Squoosh-with-CLI) 0.9.1 does not run on Node 24: the launcher still passes `--no-experimental-fetch`, and the wasm loader then gives `fetch` a filesystem path. Its AVIF `cqLevel`, when you can run it, goes from 0 (highest quality) to 63, the opposite direction from sharp's quality number. The results file prints the settings that were actually used.

Those settings are not tuned to the same visual score. Use the table to compare size and time, not to declare a winner on quality.

## Checks

```bash
npm run typecheck
npm test
```
