# imgconv

Convert selected images and folders to WebP, AVIF, JPEG, or PNG. A Finder Quick Action calls a small CLI. The CLI talks to an encoder interface, so sharp can be replaced later without changing the Quick Action.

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
| `--to` | `webp`, `avif`, `jpeg` (or `jpg`), or `png` |
| `--preset` | `smaller`, `balanced` (default), or `best` |
| `--engine` | `sharp` (default), `squoosh`, `imagemagick`, or `external` |
| `--out-dir` | Write into this directory instead of beside each source. Subfolders are kept. Several folders land under their own names |
| `--scale` | Downscale both sides by `0.25`, `0.33`, `0.5`, `0.66`, `0.75`, or `0.8`. Omit it to keep the original pixel size |
| `--overwrite` | Replace an existing result |
| `--keep-metadata` | Keep EXIF and other metadata, including GPS |

`photo.jpg` converted to AVIF becomes `photo.avif`. A same-format result becomes `photo.opt.jpg`, so the source is never the destination. With `--out-dir ./out`, `Album/2024/shot.jpg` becomes `out/2024/shot.webp`. Passing several folders places each one under its own name, such as `out/Vacation/` and `out/Scans/`. Existing results are skipped unless `--overwrite` is set. Folders are walked recursively. Hidden files are skipped unless you pass the hidden file itself. ICC profiles stay. Other metadata is dropped unless `--keep-metadata` is set.

`--scale 0.5` shrinks each side by half after EXIF orientation and writes `photo@0.5x.avif`. A later `--scale 0.25` writes `photo@0.25x.avif` beside it. The suffix is the [AssetPack](https://pixijs.io/assetpack/docs/guide/pipes/mipmap/) resolution template `@%%x`, so Pixi draws the smaller image at the original size. Each side is rounded, and stays at least 1 pixel, so `0.33` turns 100×50 into 33×17 and the file `photo@0.33x.avif`. A same-format half-size result is `photo@0.5x.jpg`. Any other factor is rejected. The external engine cannot downscale, and that file fails.

Defaults, preset numbers, and external commands are in [Configuration](#configuration).

## Configuration

Two files. A flag on the command line wins over either file.

| File | Used for |
| --- | --- |
| `~/.config/imgconv/config.json` | Default `preset`, default `engine`, and `params` for sharp, squoosh, and ImageMagick |
| `~/.config/imgconv/engines.json` | The shell commands `--engine external` runs. The other engines ignore this file |

`IMGCONV_CONFIG` and `IMGCONV_ENGINES` select different paths. `--engines` selects a different external file for one run.

```bash
mkdir -p ~/.config/imgconv
cp config.example.json ~/.config/imgconv/config.json
cp engines.example.json ~/.config/imgconv/engines.json
```

### Defaults and preset params

[config.example.json](config.example.json) lists every built-in number. A field you leave out keeps that built-in value, so a short file is enough:

```json
{
  "engine": "squoosh",
  "preset": "smaller",
  "params": {
    "sharp": { "jpeg": { "balanced": { "quality": 82 } } },
    "squoosh": { "avif": { "smaller": { "quality": 30, "speed": 8 } } },
    "imagemagick": { "webp": { "best": { "quality": 90 } } }
  }
}
```

`engine` is `sharp` (the default), `squoosh`, `imagemagick`, or `external`. `preset` is `smaller`, `balanced` (the default), or `best`. The Quick Action uses this preset. It does not ask for an engine.

`params` is grouped by engine, then format (`jpeg`, `webp`, `avif`, `png`), then preset. Accepted fields:

| Engine | Format | Fields |
| --- | --- | --- |
| sharp | jpeg | `quality`, `mozjpeg`, `progressive`, `trellisQuantisation`, `overshootDeringing`, `optimiseScans` |
| sharp | webp | `quality`, `effort`, `smartSubsample` |
| sharp | avif | `quality`, `effort`, `chromaSubsampling` (`4:2:0` or `4:4:4`) |
| sharp | png | `palette`, `quality`, `effort`, `compressionLevel`, `adaptiveFiltering` |
| squoosh | jpeg | `quality` |
| squoosh | webp | `quality`, `method` |
| squoosh | avif | `quality` (0 is lowest, 100 is lossless), `speed`, `subsample` |
| squoosh | png | `level` |
| imagemagick | jpeg, webp, avif | `quality` |
| imagemagick | png | `compressionLevel` |

An unknown field, a value of the wrong type, or an unknown engine name fails before any file is encoded. `params` does not change an external command.

### External commands

`"engine": "external"`, or `--engine external`, runs one command per format from `engines.json`. There is no engines file until you copy [engines.example.json](engines.example.json). Each format you list needs `command` and `args`. `values` holds the strings substituted for that preset. A format you leave out cannot be encoded.

```json
{
  "webp": {
    "command": "cwebp",
    "args": ["-q", "{quality}", "-m", "6", "{input}", "-o", "{output}"],
    "values": {
      "smaller": { "quality": "68" },
      "balanced": { "quality": "78" },
      "best": { "quality": "86" }
    }
  }
}
```

`{input}`, `{output}`, and `{preset}` are filled in on every argument. Any other `{name}` must be present in `values` for the preset in use, as a string or a number. A missing name fails that file.

The example file starts from `cjpeg`, `oxipng`, `cwebp`, and `avifenc`. `cjpeg` reads PPM or BMP, not PNG or JPEG, so point `jpeg.command` at a build that accepts your files, or at another encoder. `oxipng` only reads PNG.

## Desktop

A small window for the same convert pipeline, on macOS and Windows. It stays narrow: drop images, pick format, preset, engine, and scale, then convert. Scale offers the same factors as `--scale`, plus Custom for any factor greater than 0 and less than 1. Params edits the shared `config.json` (preset, engine, and the numbers for the selected engine). Format, scale, overwrite, metadata, and the output folder stay with the app. Click a finished row to open the comparison window (wipe, flicker, or pixel difference).

```bash
cd desktop
pnpm install
pnpm dev
```

`pnpm package:mac` writes a dmg and zip. `pnpm package:win` writes an NSIS installer and a portable exe. Run each one on that operating system. Sharp's native binary has to match the machine, and the packager copies the Squoosh codecs next to the app. Installers land in `desktop/release/`.

The config file is still `~/.config/imgconv/config.json` on every platform, so the CLI and this window share preset, engine, and params. On Windows that directory is under your user profile, not `%APPDATA%`.

## Finder

On macOS, with Node 24 on your `PATH`:

```bash
bash macos/install.sh
```

On a Mac where installing Node itself is a problem, the installer can keep a private copy:

```bash
bash macos/install.sh --bundle-node
```

`--bundle-node` downloads the pinned Node 24 build from nodejs.org into `~/.local/share/imgconv/node/` and records that binary. The checksums live in [macos/node-release.json](macos/node-release.json). If that copy is already the pinned version, the download is skipped. A later `macos/install.sh` with no Node 24 on `PATH` reuses it. The desktop dmg and Windows installer are unchanged. They already ship a runtime.

The installer writes `~/.local/bin/imgconv` and copies `macos/convert-images.sh` to `~/.local/share/imgconv/`. Quick Actions start with `PATH` set to `/usr/bin:/bin:/usr/sbin:/sbin` and skip your shell profile. The wrapper runs the Node recorded at install. When that file is gone, it looks for Node.js 24 or newer in Homebrew (Apple Silicon, Intel, and a keg-only formula such as `node@24`), Vite+ (`~/.vite-plus` and `~/.local/share/vite-plus`), nvm, fnm, Volta, mise, asdf, nodenv, n, proto, and `~/.local/share/imgconv/node`. It puts that Node's directory, `/opt/homebrew/bin`, and `/usr/local/bin` on `PATH` for the run, so Homebrew tools such as ImageMagick stay reachable. `IMGCONV_NODE` forces one binary. Run the installer again after moving the repo or pulling changes under `macos/`. An already installed Quick Action keeps the previous format dialog until then.

Add the Quick Action once in Automator:

1. Choose **New Document**, then **Quick Action**.
2. Set **Workflow receives current** to **files or folders** in **Finder**.
3. Add **Run Shell Script**. Set **Pass input** to **as arguments**.
4. Set the script to:

```bash
"$HOME/.local/share/imgconv/convert-images.sh" "$@"
```

5. Save. Automator stores it in `~/Library/Services`, and that save is what registers it with Finder.

In Finder, select images and/or folders, then right-click, **Quick Actions**, and choose the name you saved. Pick WebP, AVIF, JPEG, or PNG. WebP is the default. Then pick a scale: Original (the default), 25%, 33%, 50%, 66%, 75%, or 80%. The preset comes from config, or `balanced`. A notification shows the summary. `IMGCONV_SCALE` skips that list, the same way `IMGCONV_FORMAT` skips the format list. Unset, it leaves the pixels at their original size when the format was also provided up front.

**Pass input** has to stay **as arguments**. **to stdin** leaves the script with no paths, so it reports that no files were selected. The **Run** button inside Automator has no Finder selection and fails the same way. macOS's built-in **Convert Image** action is separate and only offers JPEG, PNG, and HEIF.

## Engines

`sharp` is the default. It encodes all four formats through libvips.

`--engine squoosh` encodes with the MozJPEG, WebP, AVIF, and OxiPNG builds from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) submodule (`vendor/squoosh`, commit recorded in `src/engines/squoosh-codecs/SQUOOSH_PIN`). imgconv decodes with sharp and calls those wasm encoders in-process. Squoosh bakes EXIF orientation into the pixels and does not keep metadata. `--keep-metadata` fails the file instead of dropping GPS quietly. `scripts/build-squoosh-codecs.sh` rebuilds the four codecs for Node after the pin moves.

Preset starting points for squoosh:

- AVIF quality 37 / 48 / 62 (0 is lowest, 100 is lossless), speed 8 / 6 / 4, 4:2:0
- WebP quality 68 / 78 / 86, method 6
- JPEG MozJPEG quality 70 / 80 / 88
- PNG OxiPNG level 2, lossless at every preset

`--engine imagemagick` runs `magick`, or `convert` when `magick` is not on `PATH`. It auto-orients, then applies `--scale` as an exact pixel size. Metadata is stripped unless `--keep-metadata` is set.

Preset starting points for ImageMagick:

- AVIF quality 50 / 60 / 70
- WebP quality 68 / 78 / 86
- JPEG quality 70 / 80 / 88
- PNG compression level 9

`--engine external` runs the commands in `~/.config/imgconv/engines.json`. The shape of that file, the `{input}` placeholders, and the example tools are in [External commands](#external-commands). The Quick Action does not know which encoder is behind the CLI. `--scale` fails the file for this engine.

Preset starting points for sharp:

- AVIF quality 50 / 60 / 70, effort 4 / 6 / 8, 4:2:0
- WebP quality 68 / 78 / 86, effort 6, smart subsample
- JPEG mozjpeg quality 70 / 80 / 88, progressive, trellis, optimized scans
- PNG lossless at balanced and best. `smaller` quantizes to a palette, so it is lossy

Up to two images are encoded at a time.

## Benchmark

`npm run bench` downloads the four Squoosh demo files (three raster images and the SVG icon), encodes the raster files with sharp, with squoosh, and with whatever specialist CLIs are on `PATH`, and writes [bench/results.md](bench/results.md).

```bash
npm run bench
```

The SVG is the 13KB Squoosh icon. It is not a PNG, JPEG, WebP, or AVIF input, so the benchmark records it and does not encode it.

Installed tools are picked up automatically: `avifenc`, `cwebp`, `cjpeg` (with ImageMagick for the PPM decode), `jpegoptim` (JPEG sources only), `oxipng` (PNG sources only), and ImageMagick. Squoosh is always included from the submodule codecs. Its AVIF `quality` goes from 0 (lowest) to 100 (lossless), the same direction as sharp's quality number. The results file prints the settings that were actually used.

Those settings are not tuned to the same visual score. Use the table to compare size and time, not to declare a winner on quality.

## Checks

```bash
npm run typecheck
npm test
```
