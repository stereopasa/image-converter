# Encoder benchmark

Generated 5 Dec 2026, 19:25 (Europe/Sofia) by `npm run bench`.

The raster files are the demos linked from [squoosh.app](https://squoosh.app): large photo, artwork, and device screen, from the [Squoosh repository](https://github.com/GoogleChromeLabs/squoosh/tree/dev/src/shared/prerendered-app/Intro/imgs/demos). The fourth demo is an SVG icon. This converter does not take SVG, so that file is downloaded and then skipped.

Each row is one encode. Quality knobs are the preset for that tool. They are not matched to the same visual score, so a smaller file is not by itself a better picture. `sharp` is the encoder the `imgconv` CLI uses.

ImageMagick 6.9 writes the same WebP bytes for every `-quality` value here, so its three WebP rows are one default encode repeated. `@frostoven/squoosh-cli` 0.9.1 does not start on Node 24: the launcher still passes `--no-experimental-fetch`, and the wasm loader then gives `fetch` a filesystem path.

## Machine

- linux x64, 4 cores, 15.6 GB RAM
- Node v24.23.0
- sharp 0.35.6, libvips 8.18.8, mozjpeg 0826579, heif 1.23.7
- avifenc: Version: 1.0.4 (dav1d [dec]:1.4.1, libgav1 [dec]:0.18.0, aom [enc/dec]:v3.8.2, rav1e [enc]:0.7.1 (UNKNOWN), svt [enc]:v1.7.0)
- cwebp: 1.3.2
- cjpeg: libjpeg-turbo version 2.1.5 (build 20240408)
- jpegoptim: jpegoptim v1.4.7  x86_64-pc-linux-gnu (Jun 20 2022)
- oxipng: oxipng 10.2.1
- convert: Version: ImageMagick 6.9.12-98 Q16 x86_64 18038 https://legacy.imagemagick.org
- squoosh-cli: not on PATH (0.9.1 does not start on Node 24)
- Converters in this run: sharp, avifenc, cwebp, cjpeg, jpegoptim, oxipng, imagemagick

## Images

- `demo-large-photo.jpg` (Large photo, Squoosh calls it photo.jpg) — 3872×2592, 2.66 MB
- `demo-artwork.jpg` (Artwork, Squoosh calls it art.jpg) — 3960×1532, 2.79 MB
- `demo-device-screen.png` (Device screen, Squoosh calls it pixel3.png) — 706×1442, 1.55 MB
- `squoosh.svg` (SVG icon, Squoosh calls it squoosh.svg, 13KB) — skipped, SVG

## Smallest file at these settings

This only compares the files produced above. It is not a quality ranking.

| Image | Format | Preset | Smallest | Output | Next |
| --- | --- | --- | --- | --- | --- |
| demo-artwork.jpg | avif | balanced | avifenc | 307.3 KB | sharp 312.8 KB |
| demo-artwork.jpg | avif | best | avifenc | 420.0 KB | sharp 437.7 KB |
| demo-artwork.jpg | avif | smaller | avifenc | 167.8 KB | sharp 212.7 KB |
| demo-artwork.jpg | jpeg | balanced | sharp | 453.7 KB | cjpeg 551.4 KB |
| demo-artwork.jpg | jpeg | best | sharp | 626.8 KB | cjpeg 737.5 KB |
| demo-artwork.jpg | jpeg | smaller | sharp | 334.8 KB | cjpeg 437.2 KB |
| demo-artwork.jpg | png | balanced | imagemagick | 4.87 MB | sharp 4.89 MB |
| demo-artwork.jpg | png | best | sharp | 4.89 MB |  |
| demo-artwork.jpg | png | smaller | sharp | 1.66 MB |  |
| demo-artwork.jpg | webp | balanced | imagemagick | 309.6 KB | sharp 352.4 KB |
| demo-artwork.jpg | webp | best | imagemagick | 309.6 KB | sharp 556.3 KB |
| demo-artwork.jpg | webp | smaller | sharp | 268.5 KB | cwebp 268.5 KB |
| demo-device-screen.png | avif | balanced | sharp | 96.5 KB | avifenc 131.0 KB |
| demo-device-screen.png | avif | best | sharp | 132.6 KB | avifenc 158.4 KB |
| demo-device-screen.png | avif | smaller | sharp | 68.0 KB | avifenc 89.6 KB |
| demo-device-screen.png | jpeg | balanced | sharp | 172.7 KB | cjpeg 199.5 KB |
| demo-device-screen.png | jpeg | best | sharp | 224.4 KB | cjpeg 253.9 KB |
| demo-device-screen.png | jpeg | smaller | sharp | 135.6 KB | cjpeg 164.6 KB |
| demo-device-screen.png | png | balanced | oxipng | 1.35 MB | imagemagick 1.42 MB |
| demo-device-screen.png | png | best | sharp | 1.42 MB |  |
| demo-device-screen.png | png | smaller | sharp | 407.2 KB |  |
| demo-device-screen.png | webp | balanced | imagemagick | 127.2 KB | sharp 139.0 KB |
| demo-device-screen.png | webp | best | imagemagick | 127.2 KB | sharp 189.0 KB |
| demo-device-screen.png | webp | smaller | sharp | 114.0 KB | cwebp 114.0 KB |
| demo-large-photo.jpg | avif | balanced | avifenc | 584.5 KB | sharp 724.0 KB |
| demo-large-photo.jpg | avif | best | avifenc | 1008.6 KB | sharp 1.14 MB |
| demo-large-photo.jpg | avif | smaller | avifenc | 289.9 KB | sharp 356.4 KB |
| demo-large-photo.jpg | jpeg | balanced | sharp | 1.03 MB | cjpeg 1.39 MB |
| demo-large-photo.jpg | jpeg | best | sharp | 1.64 MB | cjpeg 2.00 MB |
| demo-large-photo.jpg | jpeg | smaller | sharp | 744.7 KB | cjpeg 1008.8 KB |
| demo-large-photo.jpg | png | balanced | imagemagick | 12.4 MB | sharp 12.4 MB |
| demo-large-photo.jpg | png | best | sharp | 12.4 MB |  |
| demo-large-photo.jpg | png | smaller | sharp | 4.07 MB |  |
| demo-large-photo.jpg | webp | balanced | imagemagick | 688.0 KB | sharp 782.7 KB |
| demo-large-photo.jpg | webp | best | imagemagick | 688.0 KB | sharp 1.34 MB |
| demo-large-photo.jpg | webp | smaller | sharp | 559.0 KB | cwebp 559.0 KB |

## Results

| Image | Converter | Format | Preset | Output | Ratio | Seconds | Settings |
| --- | --- | --- | --- | --- | --- | --- | --- |
| demo-large-photo.jpg | sharp | avif | smaller | 356.4 KB | 13.1% | 15.27 | avif q=50 effort=4 4:2:0 |
| demo-large-photo.jpg | sharp | avif | balanced | 724.0 KB | 26.6% | 64.86 | avif q=60 effort=6 4:2:0 |
| demo-large-photo.jpg | sharp | avif | best | 1.14 MB | 42.8% | 128.17 | avif q=70 effort=8 4:2:0 |
| demo-large-photo.jpg | sharp | webp | smaller | 559.0 KB | 20.5% | 2.58 | webp q=68 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | webp | balanced | 782.7 KB | 28.7% | 2.91 | webp q=78 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | webp | best | 1.34 MB | 50.3% | 3.54 | webp q=86 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | jpeg | smaller | 744.7 KB | 27.3% | 0.57 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | jpeg | balanced | 1.03 MB | 38.6% | 0.67 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | jpeg | best | 1.64 MB | 61.7% | 0.97 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | png | smaller | 4.07 MB | 153.1% | 5.64 | png palette q=75 effort=7 (lossy) |
| demo-large-photo.jpg | sharp | png | balanced | 12.4 MB | 466.4% | 2.87 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-large-photo.jpg | sharp | png | best | 12.4 MB | 466.4% | 2.99 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-large-photo.jpg | avifenc | avif | smaller | 289.9 KB | 10.6% | 0.42 | avifenc -c aom -y 420 -q 50 -s 8 --jobs all |
| demo-large-photo.jpg | avifenc | avif | balanced | 584.5 KB | 21.5% | 0.90 | avifenc -c aom -y 420 -q 60 -s 6 --jobs all |
| demo-large-photo.jpg | avifenc | avif | best | 1008.6 KB | 37.0% | 5.42 | avifenc -c aom -y 420 -q 70 -s 4 --jobs all |
| demo-large-photo.jpg | cwebp | webp | smaller | 559.0 KB | 20.5% | 1.95 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cwebp | webp | balanced | 782.7 KB | 28.7% | 2.15 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cwebp | webp | best | 1.34 MB | 50.3% | 2.79 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cjpeg | jpeg | smaller | 1008.8 KB | 37.0% | 0.32 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | cjpeg | jpeg | balanced | 1.39 MB | 52.2% | 0.31 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | cjpeg | jpeg | best | 2.00 MB | 75.2% | 0.33 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | jpegoptim | jpeg | smaller | 1.01 MB | 38.1% | 0.13 | jpegoptim --max=70 --strip-all |
| demo-large-photo.jpg | jpegoptim | jpeg | balanced | 1.46 MB | 55.0% | 0.13 | jpegoptim --max=80 --strip-all |
| demo-large-photo.jpg | jpegoptim | jpeg | best | 2.12 MB | 79.6% | 0.15 | jpegoptim --max=88 --strip-all |
| demo-large-photo.jpg | imagemagick | webp | smaller | 688.0 KB | 25.2% | 0.87 | convert -quality 68 |
| demo-large-photo.jpg | imagemagick | webp | balanced | 688.0 KB | 25.2% | 0.87 | convert -quality 78 |
| demo-large-photo.jpg | imagemagick | webp | best | 688.0 KB | 25.2% | 0.89 | convert -quality 86 |
| demo-large-photo.jpg | imagemagick | jpeg | smaller | 1.19 MB | 44.7% | 0.22 | convert -quality 70 |
| demo-large-photo.jpg | imagemagick | jpeg | balanced | 1.72 MB | 64.7% | 0.23 | convert -quality 80 |
| demo-large-photo.jpg | imagemagick | jpeg | best | 2.46 MB | 92.5% | 0.25 | convert -quality 88 |
| demo-large-photo.jpg | imagemagick | png | balanced | 12.4 MB | 465.3% | 6.80 | convert png:compression-level=9 |
| demo-artwork.jpg | sharp | avif | smaller | 212.7 KB | 7.5% | 8.55 | avif q=50 effort=4 4:2:0 |
| demo-artwork.jpg | sharp | avif | balanced | 312.8 KB | 11.0% | 29.57 | avif q=60 effort=6 4:2:0 |
| demo-artwork.jpg | sharp | avif | best | 437.7 KB | 15.3% | 60.65 | avif q=70 effort=8 4:2:0 |
| demo-artwork.jpg | sharp | webp | smaller | 268.5 KB | 9.4% | 1.28 | webp q=68 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | webp | balanced | 352.4 KB | 12.3% | 1.36 | webp q=78 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | webp | best | 556.3 KB | 19.5% | 1.53 | webp q=86 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | jpeg | smaller | 334.8 KB | 11.7% | 0.31 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | jpeg | balanced | 453.7 KB | 15.9% | 0.36 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | jpeg | best | 626.8 KB | 22.0% | 0.42 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | png | smaller | 1.66 MB | 59.5% | 1.47 | png palette q=75 effort=7 (lossy) |
| demo-artwork.jpg | sharp | png | balanced | 4.89 MB | 175.3% | 0.83 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-artwork.jpg | sharp | png | best | 4.89 MB | 175.3% | 0.83 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-artwork.jpg | avifenc | avif | smaller | 167.8 KB | 5.9% | 0.20 | avifenc -c aom -y 420 -q 50 -s 8 --jobs all |
| demo-artwork.jpg | avifenc | avif | balanced | 307.3 KB | 10.8% | 0.48 | avifenc -c aom -y 420 -q 60 -s 6 --jobs all |
| demo-artwork.jpg | avifenc | avif | best | 420.0 KB | 14.7% | 2.55 | avifenc -c aom -y 420 -q 70 -s 4 --jobs all |
| demo-artwork.jpg | cwebp | webp | smaller | 268.5 KB | 9.4% | 0.93 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-artwork.jpg | cwebp | webp | balanced | 352.4 KB | 12.3% | 1.00 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-artwork.jpg | cwebp | webp | best | 556.3 KB | 19.5% | 1.15 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-artwork.jpg | cjpeg | jpeg | smaller | 437.2 KB | 15.3% | 0.20 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | cjpeg | jpeg | balanced | 551.4 KB | 19.3% | 0.19 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | cjpeg | jpeg | best | 737.5 KB | 25.8% | 0.20 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | jpegoptim | jpeg | smaller | 457.6 KB | 16.0% | 0.08 | jpegoptim --max=70 --strip-all |
| demo-artwork.jpg | jpegoptim | jpeg | balanced | 581.7 KB | 20.4% | 0.08 | jpegoptim --max=80 --strip-all |
| demo-artwork.jpg | jpegoptim | jpeg | best | 786.9 KB | 27.6% | 0.08 | jpegoptim --max=88 --strip-all |
| demo-artwork.jpg | imagemagick | webp | smaller | 309.6 KB | 10.8% | 0.43 | convert -quality 68 |
| demo-artwork.jpg | imagemagick | webp | balanced | 309.6 KB | 10.8% | 0.43 | convert -quality 78 |
| demo-artwork.jpg | imagemagick | webp | best | 309.6 KB | 10.8% | 0.45 | convert -quality 86 |
| demo-artwork.jpg | imagemagick | jpeg | smaller | 558.4 KB | 19.6% | 0.14 | convert -quality 70 |
| demo-artwork.jpg | imagemagick | jpeg | balanced | 721.9 KB | 25.3% | 0.13 | convert -quality 80 |
| demo-artwork.jpg | imagemagick | jpeg | best | 1000.0 KB | 35.0% | 0.13 | convert -quality 88 |
| demo-artwork.jpg | imagemagick | png | balanced | 4.87 MB | 174.8% | 1.24 | convert png:compression-level=9 |
| demo-device-screen.png | sharp | avif | smaller | 68.0 KB | 4.3% | 2.91 | avif q=50 effort=4 4:2:0 |
| demo-device-screen.png | sharp | avif | balanced | 96.5 KB | 6.1% | 8.35 | avif q=60 effort=6 4:2:0 |
| demo-device-screen.png | sharp | avif | best | 132.6 KB | 8.4% | 14.49 | avif q=70 effort=8 4:2:0 |
| demo-device-screen.png | sharp | webp | smaller | 114.0 KB | 7.2% | 3.89 | webp q=68 effort=6 smartSubsample |
| demo-device-screen.png | sharp | webp | balanced | 139.0 KB | 8.8% | 6.06 | webp q=78 effort=6 smartSubsample |
| demo-device-screen.png | sharp | webp | best | 189.0 KB | 11.9% | 3.95 | webp q=86 effort=6 smartSubsample |
| demo-device-screen.png | sharp | jpeg | smaller | 135.6 KB | 8.6% | 0.10 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | jpeg | balanced | 172.7 KB | 10.9% | 0.11 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | jpeg | best | 224.4 KB | 14.2% | 0.14 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | png | smaller | 407.2 KB | 25.7% | 1.44 | png palette q=75 effort=7 (lossy) |
| demo-device-screen.png | sharp | png | balanced | 1.42 MB | 91.9% | 0.41 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-device-screen.png | sharp | png | best | 1.42 MB | 91.9% | 0.36 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-device-screen.png | avifenc | avif | smaller | 89.6 KB | 5.7% | 0.17 | avifenc -c aom -y 420 -q 50 -s 8 --jobs all |
| demo-device-screen.png | avifenc | avif | balanced | 131.0 KB | 8.3% | 0.35 | avifenc -c aom -y 420 -q 60 -s 6 --jobs all |
| demo-device-screen.png | avifenc | avif | best | 158.4 KB | 10.0% | 1.53 | avifenc -c aom -y 420 -q 70 -s 4 --jobs all |
| demo-device-screen.png | cwebp | webp | smaller | 114.0 KB | 7.2% | 1.08 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-device-screen.png | cwebp | webp | balanced | 139.0 KB | 8.8% | 1.09 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-device-screen.png | cwebp | webp | best | 189.0 KB | 11.9% | 1.11 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-device-screen.png | cjpeg | jpeg | smaller | 164.6 KB | 10.4% | 0.08 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | cjpeg | jpeg | balanced | 199.5 KB | 12.6% | 0.07 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | cjpeg | jpeg | best | 253.9 KB | 16.0% | 0.07 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | oxipng | png | balanced | 1.35 MB | 87.5% | 1.40 | oxipng -o 4 --strip safe (lossless, same pixels at every effort) |
| demo-device-screen.png | imagemagick | webp | smaller | 127.2 KB | 8.0% | 0.16 | convert -quality 68 |
| demo-device-screen.png | imagemagick | webp | balanced | 127.2 KB | 8.0% | 0.16 | convert -quality 78 |
| demo-device-screen.png | imagemagick | webp | best | 127.2 KB | 8.0% | 0.16 | convert -quality 86 |
| demo-device-screen.png | imagemagick | jpeg | smaller | 169.9 KB | 10.7% | 0.05 | convert -quality 70 |
| demo-device-screen.png | imagemagick | jpeg | balanced | 207.9 KB | 13.1% | 0.05 | convert -quality 80 |
| demo-device-screen.png | imagemagick | jpeg | best | 266.9 KB | 16.8% | 0.05 | convert -quality 88 |
| demo-device-screen.png | imagemagick | png | balanced | 1.42 MB | 91.7% | 0.77 | convert png:compression-level=9 |
