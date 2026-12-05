# Encoder benchmark

Generated 5 Dec 2026, 20:54 (Europe/Sofia) by `npm run bench`.

The raster files are the demos linked from [squoosh.app](https://squoosh.app): large photo, artwork, and device screen, from the [Squoosh repository](https://github.com/GoogleChromeLabs/squoosh/tree/dev/src/shared/prerendered-app/Intro/imgs/demos). The fourth demo is an SVG icon. This converter does not take SVG, so that file is downloaded and then skipped.

Each row is one encode. Quality knobs are the preset for that tool. They are not matched to the same visual score, so a smaller file is not by itself a better picture. `sharp` is the default `imgconv` encoder. `squoosh` is available with `--engine squoosh`.

Squoosh rows come from `@frostoven/libsquoosh`, because the `squoosh-cli` launcher's `--no-experimental-fetch` is invalid on this Node. AVIF `cqLevel` runs from 0 (highest quality) to 63, the opposite of sharp's quality number.

## Machine

- darwin arm64, 10 cores, 16.0 GB RAM
- Node v26.14.0
- sharp 0.35.6, libvips 8.18.8, mozjpeg 0826579, heif 1.23.7
- @frostoven/libsquoosh 0.4.8
- avifenc: not installed
- cwebp: 1.6.0
- cjpeg: libjpeg-turbo version 3.2.1 (build 20261026)
- jpegoptim: not installed
- oxipng: not installed
- convert: Version: ImageMagick 7.1.1-6 Q16-HDRI aarch64 21020 https://imagemagick.org
- Converters in this run: sharp, cwebp, cjpeg, imagemagick, squoosh

## Images

- `demo-large-photo.jpg` (Large photo, Squoosh calls it photo.jpg) — 3872×2592, 2.66 MB
- `demo-artwork.jpg` (Artwork, Squoosh calls it art.jpg) — 3960×1532, 2.79 MB
- `demo-device-screen.png` (Device screen, Squoosh calls it pixel3.png) — 706×1442, 1.55 MB
- `squoosh.svg` (SVG icon, Squoosh calls it squoosh.svg, 13KB) — skipped, SVG

## Smallest file at these settings

This only compares the files produced above. It is not a quality ranking.

| Image | Format | Preset | Smallest | Output | Next |
| --- | --- | --- | --- | --- | --- |
| demo-artwork.jpg | avif | balanced | squoosh | 172.5 KB | sharp 314.4 KB |
| demo-artwork.jpg | avif | best | squoosh | 331.8 KB | sharp 438.7 KB |
| demo-artwork.jpg | avif | smaller | squoosh | 82.8 KB | sharp 214.1 KB |
| demo-artwork.jpg | jpeg | balanced | sharp | 453.7 KB | squoosh 515.4 KB |
| demo-artwork.jpg | jpeg | best | sharp | 628.3 KB | squoosh 720.5 KB |
| demo-artwork.jpg | jpeg | smaller | sharp | 334.8 KB | squoosh 334.8 KB |
| demo-artwork.jpg | png | balanced | imagemagick | 4.87 MB | sharp 4.89 MB |
| demo-artwork.jpg | png | best | sharp | 4.89 MB |  |
| demo-artwork.jpg | png | smaller | sharp | 1.66 MB |  |
| demo-artwork.jpg | webp | balanced | squoosh | 334.7 KB | sharp 352.4 KB |
| demo-artwork.jpg | webp | best | squoosh | 514.9 KB | imagemagick 540.7 KB |
| demo-artwork.jpg | webp | smaller | squoosh | 259.3 KB | sharp 268.5 KB |
| demo-device-screen.png | avif | balanced | squoosh | 86.9 KB | sharp 98.1 KB |
| demo-device-screen.png | avif | best | squoosh | 134.1 KB | sharp 134.5 KB |
| demo-device-screen.png | avif | smaller | squoosh | 52.9 KB | imagemagick 68.8 KB |
| demo-device-screen.png | jpeg | balanced | sharp | 172.7 KB | squoosh 192.0 KB |
| demo-device-screen.png | jpeg | best | sharp | 224.4 KB | squoosh 251.0 KB |
| demo-device-screen.png | jpeg | smaller | sharp | 135.6 KB | squoosh 135.9 KB |
| demo-device-screen.png | png | balanced | squoosh | 1.36 MB | imagemagick 1.42 MB |
| demo-device-screen.png | png | best | sharp | 1.42 MB |  |
| demo-device-screen.png | png | smaller | sharp | 407.2 KB |  |
| demo-device-screen.png | webp | balanced | squoosh | 134.5 KB | sharp 139.0 KB |
| demo-device-screen.png | webp | best | squoosh | 182.0 KB | imagemagick 186.9 KB |
| demo-device-screen.png | webp | smaller | squoosh | 111.3 KB | sharp 114.0 KB |
| demo-large-photo.jpg | avif | balanced | squoosh | 250.5 KB | sharp 721.4 KB |
| demo-large-photo.jpg | avif | best | squoosh | 704.3 KB | imagemagick 1.11 MB |
| demo-large-photo.jpg | avif | smaller | squoosh | 160.1 KB | sharp 355.1 KB |
| demo-large-photo.jpg | jpeg | balanced | sharp | 1.03 MB | squoosh 1.14 MB |
| demo-large-photo.jpg | jpeg | best | sharp | 1.64 MB | squoosh 1.79 MB |
| demo-large-photo.jpg | jpeg | smaller | squoosh | 741.7 KB | sharp 744.7 KB |
| demo-large-photo.jpg | png | balanced | squoosh | 11.9 MB | imagemagick 12.4 MB |
| demo-large-photo.jpg | png | best | sharp | 12.4 MB |  |
| demo-large-photo.jpg | png | smaller | sharp | 4.07 MB |  |
| demo-large-photo.jpg | webp | balanced | squoosh | 761.7 KB | sharp 782.7 KB |
| demo-large-photo.jpg | webp | best | squoosh | 1.30 MB | sharp 1.34 MB |
| demo-large-photo.jpg | webp | smaller | squoosh | 544.9 KB | sharp 559.0 KB |

## Results

| Image | Converter | Format | Preset | Output | Ratio | Seconds | Settings |
| --- | --- | --- | --- | --- | --- | --- | --- |
| demo-large-photo.jpg | sharp | avif | smaller | 355.1 KB | 13.0% | 1.41 | avif q=50 effort=4 4:2:0 |
| demo-large-photo.jpg | sharp | avif | balanced | 721.4 KB | 26.5% | 5.92 | avif q=60 effort=6 4:2:0 |
| demo-large-photo.jpg | sharp | avif | best | 1.14 MB | 42.7% | 11.30 | avif q=70 effort=8 4:2:0 |
| demo-large-photo.jpg | sharp | webp | smaller | 559.0 KB | 20.5% | 1.62 | webp q=68 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | webp | balanced | 782.7 KB | 28.7% | 1.85 | webp q=78 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | webp | best | 1.34 MB | 50.3% | 2.30 | webp q=86 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | jpeg | smaller | 744.7 KB | 27.3% | 0.58 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | jpeg | balanced | 1.03 MB | 38.6% | 0.68 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | jpeg | best | 1.64 MB | 61.7% | 0.92 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | png | smaller | 4.07 MB | 153.1% | 4.02 | png palette q=75 effort=7 (lossy) |
| demo-large-photo.jpg | sharp | png | balanced | 12.4 MB | 466.4% | 2.37 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-large-photo.jpg | sharp | png | best | 12.4 MB | 466.4% | 2.27 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-large-photo.jpg | cwebp | webp | smaller | 559.0 KB | 20.5% | 1.65 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cwebp | webp | balanced | 782.7 KB | 28.7% | 1.88 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cwebp | webp | best | 1.34 MB | 50.3% | 2.35 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cjpeg | jpeg | smaller | 1008.8 KB | 37.0% | 0.37 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | cjpeg | jpeg | balanced | 1.39 MB | 52.2% | 0.33 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | cjpeg | jpeg | best | 2.00 MB | 75.2% | 0.36 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | imagemagick | avif | smaller | 461.8 KB | 17.0% | 0.51 | magick -quality 50 |
| demo-large-photo.jpg | imagemagick | avif | balanced | 746.3 KB | 27.4% | 0.53 | magick -quality 60 |
| demo-large-photo.jpg | imagemagick | avif | best | 1.11 MB | 41.6% | 0.58 | magick -quality 70 |
| demo-large-photo.jpg | imagemagick | webp | smaller | 607.9 KB | 22.3% | 0.79 | magick -quality 68 |
| demo-large-photo.jpg | imagemagick | webp | balanced | 823.0 KB | 30.2% | 0.87 | magick -quality 78 |
| demo-large-photo.jpg | imagemagick | webp | best | 1.41 MB | 52.8% | 0.96 | magick -quality 86 |
| demo-large-photo.jpg | imagemagick | jpeg | smaller | 1.19 MB | 44.7% | 0.20 | magick -quality 70 |
| demo-large-photo.jpg | imagemagick | jpeg | balanced | 1.72 MB | 64.7% | 0.20 | magick -quality 80 |
| demo-large-photo.jpg | imagemagick | jpeg | best | 2.46 MB | 92.5% | 0.21 | magick -quality 88 |
| demo-large-photo.jpg | imagemagick | png | balanced | 12.4 MB | 465.3% | 6.93 | magick png:compression-level=9 |
| demo-large-photo.jpg | squoosh | avif | smaller | 160.1 KB | 5.9% | 1.25 | libsquoosh avif cqLevel=40 speed=8 subsample=1 |
| demo-large-photo.jpg | squoosh | avif | balanced | 250.5 KB | 9.2% | 2.55 | libsquoosh avif cqLevel=33 speed=6 subsample=1 |
| demo-large-photo.jpg | squoosh | avif | best | 704.3 KB | 25.8% | 18.40 | libsquoosh avif cqLevel=24 speed=4 subsample=1 |
| demo-large-photo.jpg | squoosh | webp | smaller | 544.9 KB | 20.0% | 1.95 | libsquoosh webp quality=68 method=6 |
| demo-large-photo.jpg | squoosh | webp | balanced | 761.7 KB | 28.0% | 2.17 | libsquoosh webp quality=78 method=6 |
| demo-large-photo.jpg | squoosh | webp | best | 1.30 MB | 48.7% | 2.79 | libsquoosh webp quality=86 method=6 |
| demo-large-photo.jpg | squoosh | jpeg | smaller | 741.7 KB | 27.2% | 1.05 | libsquoosh mozjpeg quality=70 |
| demo-large-photo.jpg | squoosh | jpeg | balanced | 1.14 MB | 42.7% | 1.37 | libsquoosh mozjpeg quality=80 |
| demo-large-photo.jpg | squoosh | jpeg | best | 1.79 MB | 67.4% | 1.79 | libsquoosh mozjpeg quality=88 |
| demo-large-photo.jpg | squoosh | png | balanced | 11.9 MB | 448.9% | 16.18 | libsquoosh oxipng level=2 (lossless, same pixels at every preset) |
| demo-artwork.jpg | sharp | avif | smaller | 214.1 KB | 7.5% | 0.80 | avif q=50 effort=4 4:2:0 |
| demo-artwork.jpg | sharp | avif | balanced | 314.4 KB | 11.0% | 2.76 | avif q=60 effort=6 4:2:0 |
| demo-artwork.jpg | sharp | avif | best | 438.7 KB | 15.4% | 5.70 | avif q=70 effort=8 4:2:0 |
| demo-artwork.jpg | sharp | webp | smaller | 268.5 KB | 9.4% | 0.82 | webp q=68 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | webp | balanced | 352.4 KB | 12.3% | 0.88 | webp q=78 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | webp | best | 556.3 KB | 19.5% | 0.99 | webp q=86 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | jpeg | smaller | 334.8 KB | 11.7% | 0.33 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | jpeg | balanced | 453.7 KB | 15.9% | 0.38 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | jpeg | best | 628.3 KB | 22.0% | 0.45 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | png | smaller | 1.66 MB | 59.5% | 1.13 | png palette q=75 effort=7 (lossy) |
| demo-artwork.jpg | sharp | png | balanced | 4.89 MB | 175.3% | 0.82 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-artwork.jpg | sharp | png | best | 4.89 MB | 175.3% | 0.85 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-artwork.jpg | cwebp | webp | smaller | 268.5 KB | 9.4% | 0.96 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-artwork.jpg | cwebp | webp | balanced | 352.4 KB | 12.3% | 0.92 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-artwork.jpg | cwebp | webp | best | 556.3 KB | 19.5% | 1.02 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-artwork.jpg | cjpeg | jpeg | smaller | 437.2 KB | 15.3% | 0.21 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | cjpeg | jpeg | balanced | 551.4 KB | 19.3% | 0.19 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | cjpeg | jpeg | best | 737.5 KB | 25.8% | 0.22 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | imagemagick | avif | smaller | 217.3 KB | 7.6% | 0.35 | magick -quality 50 |
| demo-artwork.jpg | imagemagick | avif | balanced | 323.0 KB | 11.3% | 0.32 | magick -quality 60 |
| demo-artwork.jpg | imagemagick | avif | best | 452.4 KB | 15.9% | 0.33 | magick -quality 70 |
| demo-artwork.jpg | imagemagick | webp | smaller | 278.1 KB | 9.7% | 0.39 | magick -quality 68 |
| demo-artwork.jpg | imagemagick | webp | balanced | 360.2 KB | 12.6% | 0.41 | magick -quality 78 |
| demo-artwork.jpg | imagemagick | webp | best | 540.7 KB | 18.9% | 0.43 | magick -quality 86 |
| demo-artwork.jpg | imagemagick | jpeg | smaller | 558.4 KB | 19.6% | 0.13 | magick -quality 70 |
| demo-artwork.jpg | imagemagick | jpeg | balanced | 721.9 KB | 25.3% | 0.13 | magick -quality 80 |
| demo-artwork.jpg | imagemagick | jpeg | best | 1000.0 KB | 35.0% | 0.13 | magick -quality 88 |
| demo-artwork.jpg | imagemagick | png | balanced | 4.87 MB | 174.8% | 1.41 | magick png:compression-level=9 |
| demo-artwork.jpg | squoosh | avif | smaller | 82.8 KB | 2.9% | 0.90 | libsquoosh avif cqLevel=40 speed=8 subsample=1 |
| demo-artwork.jpg | squoosh | avif | balanced | 172.5 KB | 6.0% | 1.43 | libsquoosh avif cqLevel=33 speed=6 subsample=1 |
| demo-artwork.jpg | squoosh | avif | best | 331.8 KB | 11.6% | 8.78 | libsquoosh avif cqLevel=24 speed=4 subsample=1 |
| demo-artwork.jpg | squoosh | webp | smaller | 259.3 KB | 9.1% | 0.99 | libsquoosh webp quality=68 method=6 |
| demo-artwork.jpg | squoosh | webp | balanced | 334.7 KB | 11.7% | 1.06 | libsquoosh webp quality=78 method=6 |
| demo-artwork.jpg | squoosh | webp | best | 514.9 KB | 18.0% | 1.20 | libsquoosh webp quality=86 method=6 |
| demo-artwork.jpg | squoosh | jpeg | smaller | 334.8 KB | 11.7% | 0.63 | libsquoosh mozjpeg quality=70 |
| demo-artwork.jpg | squoosh | jpeg | balanced | 515.4 KB | 18.1% | 0.83 | libsquoosh mozjpeg quality=80 |
| demo-artwork.jpg | squoosh | jpeg | best | 720.5 KB | 25.2% | 0.91 | libsquoosh mozjpeg quality=88 |
| demo-artwork.jpg | squoosh | png | balanced | 4.90 MB | 175.8% | 5.98 | libsquoosh oxipng level=2 (lossless, same pixels at every preset) |
| demo-device-screen.png | sharp | avif | smaller | 69.9 KB | 4.4% | 0.30 | avif q=50 effort=4 4:2:0 |
| demo-device-screen.png | sharp | avif | balanced | 98.1 KB | 6.2% | 0.78 | avif q=60 effort=6 4:2:0 |
| demo-device-screen.png | sharp | avif | best | 134.5 KB | 8.5% | 1.39 | avif q=70 effort=8 4:2:0 |
| demo-device-screen.png | sharp | webp | smaller | 114.0 KB | 7.2% | 4.52 | webp q=68 effort=6 smartSubsample |
| demo-device-screen.png | sharp | webp | balanced | 139.0 KB | 8.8% | 4.54 | webp q=78 effort=6 smartSubsample |
| demo-device-screen.png | sharp | webp | best | 189.0 KB | 11.9% | 4.59 | webp q=86 effort=6 smartSubsample |
| demo-device-screen.png | sharp | jpeg | smaller | 135.6 KB | 8.6% | 0.10 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | jpeg | balanced | 172.7 KB | 10.9% | 0.10 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | jpeg | best | 224.4 KB | 14.2% | 0.13 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | png | smaller | 407.2 KB | 25.7% | 1.03 | png palette q=75 effort=7 (lossy) |
| demo-device-screen.png | sharp | png | balanced | 1.42 MB | 91.9% | 0.32 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-device-screen.png | sharp | png | best | 1.42 MB | 91.9% | 0.32 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-device-screen.png | cwebp | webp | smaller | 114.0 KB | 7.2% | 4.58 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-device-screen.png | cwebp | webp | balanced | 139.0 KB | 8.8% | 4.56 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-device-screen.png | cwebp | webp | best | 189.0 KB | 11.9% | 4.59 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-device-screen.png | cjpeg | jpeg | smaller | 164.6 KB | 10.4% | 0.08 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | cjpeg | jpeg | balanced | 199.5 KB | 12.6% | 0.07 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | cjpeg | jpeg | best | 253.9 KB | 16.0% | 0.07 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | imagemagick | avif | smaller | 68.8 KB | 4.3% | 0.22 | magick -quality 50 |
| demo-device-screen.png | imagemagick | avif | balanced | 98.7 KB | 6.2% | 0.22 | magick -quality 60 |
| demo-device-screen.png | imagemagick | avif | best | 137.2 KB | 8.7% | 0.22 | magick -quality 70 |
| demo-device-screen.png | imagemagick | webp | smaller | 117.1 KB | 7.4% | 0.15 | magick -quality 68 |
| demo-device-screen.png | imagemagick | webp | balanced | 140.2 KB | 8.9% | 0.15 | magick -quality 78 |
| demo-device-screen.png | imagemagick | webp | best | 186.9 KB | 11.8% | 0.16 | magick -quality 86 |
| demo-device-screen.png | imagemagick | jpeg | smaller | 169.9 KB | 10.7% | 0.05 | magick -quality 70 |
| demo-device-screen.png | imagemagick | jpeg | balanced | 207.9 KB | 13.1% | 0.04 | magick -quality 80 |
| demo-device-screen.png | imagemagick | jpeg | best | 266.9 KB | 16.8% | 0.05 | magick -quality 88 |
| demo-device-screen.png | imagemagick | png | balanced | 1.42 MB | 91.7% | 0.89 | magick png:compression-level=9 |
| demo-device-screen.png | squoosh | avif | smaller | 52.9 KB | 3.3% | 0.42 | libsquoosh avif cqLevel=40 speed=8 subsample=1 |
| demo-device-screen.png | squoosh | avif | balanced | 86.9 KB | 5.5% | 0.77 | libsquoosh avif cqLevel=33 speed=6 subsample=1 |
| demo-device-screen.png | squoosh | avif | best | 134.1 KB | 8.5% | 4.43 | libsquoosh avif cqLevel=24 speed=4 subsample=1 |
| demo-device-screen.png | squoosh | webp | smaller | 111.3 KB | 7.0% | 1.50 | libsquoosh webp quality=68 method=6 |
| demo-device-screen.png | squoosh | webp | balanced | 134.5 KB | 8.5% | 1.51 | libsquoosh webp quality=78 method=6 |
| demo-device-screen.png | squoosh | webp | best | 182.0 KB | 11.5% | 1.54 | libsquoosh webp quality=86 method=6 |
| demo-device-screen.png | squoosh | jpeg | smaller | 135.9 KB | 8.6% | 0.22 | libsquoosh mozjpeg quality=70 |
| demo-device-screen.png | squoosh | jpeg | balanced | 192.0 KB | 12.1% | 0.26 | libsquoosh mozjpeg quality=80 |
| demo-device-screen.png | squoosh | jpeg | best | 251.0 KB | 15.8% | 0.30 | libsquoosh mozjpeg quality=88 |
| demo-device-screen.png | squoosh | png | balanced | 1.36 MB | 87.6% | 4.78 | libsquoosh oxipng level=2 (lossless, same pixels at every preset) |
