# Encoder benchmark

Generated 5 Dec 2026, 22:41 (Europe/Sofia) by `npm run bench`.

The raster files are the demos linked from [squoosh.app](https://squoosh.app): large photo, artwork, and device screen, from the [Squoosh repository](https://github.com/GoogleChromeLabs/squoosh/tree/dev/src/shared/prerendered-app/Intro/imgs/demos). The fourth demo is an SVG icon. This converter does not take SVG, so that file is downloaded and then skipped.

Each row is one encode. Quality knobs are the preset for that tool. They are not matched to the same visual score, so a smaller file is not by itself a better picture. `sharp` is the default `imgconv` encoder. `squoosh` is available with `--engine squoosh`.

Squoosh rows come from the codecs in `vendor/squoosh` (see `src/engines/squoosh-codecs/SQUOOSH_PIN`). AVIF `quality` runs from 0 (lowest) to 100 (lossless), the same direction as sharp's quality number.

## Machine

- darwin arm64, 10 cores, 16.0 GB RAM
- Node v26.14.0
- sharp 0.35.6, libvips 8.18.8, mozjpeg 0826579, heif 1.23.7
- squoosh 787f4b47968c (MozJPEG 4.1.5, libwebp 1.6.0, libavif 1.4.2, libaom 3.15.0, oxipng 10.2)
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
| demo-artwork.jpg | avif | balanced | squoosh | 190.1 KB | sharp 314.4 KB |
| demo-artwork.jpg | avif | best | squoosh | 333.5 KB | sharp 438.7 KB |
| demo-artwork.jpg | avif | smaller | squoosh | 121.7 KB | sharp 214.1 KB |
| demo-artwork.jpg | jpeg | balanced | sharp | 453.7 KB | squoosh 515.4 KB |
| demo-artwork.jpg | jpeg | best | sharp | 628.3 KB | squoosh 720.5 KB |
| demo-artwork.jpg | jpeg | smaller | sharp | 334.8 KB | squoosh 334.8 KB |
| demo-artwork.jpg | png | balanced | squoosh | 4.84 MB | imagemagick 4.87 MB |
| demo-artwork.jpg | png | best | sharp | 4.89 MB |  |
| demo-artwork.jpg | png | smaller | sharp | 1.66 MB |  |
| demo-artwork.jpg | webp | balanced | squoosh | 334.7 KB | sharp 352.4 KB |
| demo-artwork.jpg | webp | best | squoosh | 514.9 KB | imagemagick 540.7 KB |
| demo-artwork.jpg | webp | smaller | squoosh | 259.3 KB | sharp 268.5 KB |
| demo-device-screen.png | avif | balanced | squoosh | 62.2 KB | sharp 98.1 KB |
| demo-device-screen.png | avif | best | squoosh | 103.4 KB | sharp 134.5 KB |
| demo-device-screen.png | avif | smaller | squoosh | 44.0 KB | imagemagick 68.8 KB |
| demo-device-screen.png | jpeg | balanced | sharp | 172.7 KB | squoosh 192.0 KB |
| demo-device-screen.png | jpeg | best | sharp | 224.4 KB | squoosh 251.0 KB |
| demo-device-screen.png | jpeg | smaller | sharp | 135.6 KB | squoosh 135.9 KB |
| demo-device-screen.png | png | balanced | squoosh | 1.36 MB | imagemagick 1.42 MB |
| demo-device-screen.png | png | best | sharp | 1.42 MB |  |
| demo-device-screen.png | png | smaller | sharp | 407.2 KB |  |
| demo-device-screen.png | webp | balanced | squoosh | 134.5 KB | sharp 139.0 KB |
| demo-device-screen.png | webp | best | squoosh | 182.0 KB | imagemagick 186.9 KB |
| demo-device-screen.png | webp | smaller | squoosh | 111.3 KB | sharp 114.0 KB |
| demo-large-photo.jpg | avif | balanced | squoosh | 379.2 KB | sharp 721.4 KB |
| demo-large-photo.jpg | avif | best | squoosh | 763.0 KB | imagemagick 1.11 MB |
| demo-large-photo.jpg | avif | smaller | squoosh | 221.5 KB | sharp 355.1 KB |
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
| demo-large-photo.jpg | sharp | avif | smaller | 355.1 KB | 13.0% | 1.75 | avif q=50 effort=4 4:2:0 |
| demo-large-photo.jpg | sharp | avif | balanced | 721.4 KB | 26.5% | 6.37 | avif q=60 effort=6 4:2:0 |
| demo-large-photo.jpg | sharp | avif | best | 1.14 MB | 42.7% | 11.39 | avif q=70 effort=8 4:2:0 |
| demo-large-photo.jpg | sharp | webp | smaller | 559.0 KB | 20.5% | 1.64 | webp q=68 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | webp | balanced | 782.7 KB | 28.7% | 1.89 | webp q=78 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | webp | best | 1.34 MB | 50.3% | 2.33 | webp q=86 effort=6 smartSubsample |
| demo-large-photo.jpg | sharp | jpeg | smaller | 744.7 KB | 27.3% | 0.58 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | jpeg | balanced | 1.03 MB | 38.6% | 0.77 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | jpeg | best | 1.64 MB | 61.7% | 0.93 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-large-photo.jpg | sharp | png | smaller | 4.07 MB | 153.1% | 4.08 | png palette q=75 effort=7 (lossy) |
| demo-large-photo.jpg | sharp | png | balanced | 12.4 MB | 466.4% | 2.42 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-large-photo.jpg | sharp | png | best | 12.4 MB | 466.4% | 2.33 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-large-photo.jpg | cwebp | webp | smaller | 559.0 KB | 20.5% | 1.66 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cwebp | webp | balanced | 782.7 KB | 28.7% | 1.88 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cwebp | webp | best | 1.34 MB | 50.3% | 2.35 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-large-photo.jpg | cjpeg | jpeg | smaller | 1008.8 KB | 37.0% | 0.31 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | cjpeg | jpeg | balanced | 1.39 MB | 52.2% | 0.36 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | cjpeg | jpeg | best | 2.00 MB | 75.2% | 0.41 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-large-photo.jpg | imagemagick | avif | smaller | 461.8 KB | 17.0% | 0.60 | magick -quality 50 |
| demo-large-photo.jpg | imagemagick | avif | balanced | 746.3 KB | 27.4% | 0.54 | magick -quality 60 |
| demo-large-photo.jpg | imagemagick | avif | best | 1.11 MB | 41.6% | 0.62 | magick -quality 70 |
| demo-large-photo.jpg | imagemagick | webp | smaller | 607.9 KB | 22.3% | 0.88 | magick -quality 68 |
| demo-large-photo.jpg | imagemagick | webp | balanced | 823.0 KB | 30.2% | 0.89 | magick -quality 78 |
| demo-large-photo.jpg | imagemagick | webp | best | 1.41 MB | 52.8% | 0.97 | magick -quality 86 |
| demo-large-photo.jpg | imagemagick | jpeg | smaller | 1.19 MB | 44.7% | 0.19 | magick -quality 70 |
| demo-large-photo.jpg | imagemagick | jpeg | balanced | 1.72 MB | 64.7% | 0.20 | magick -quality 80 |
| demo-large-photo.jpg | imagemagick | jpeg | best | 2.46 MB | 92.5% | 0.22 | magick -quality 88 |
| demo-large-photo.jpg | imagemagick | png | balanced | 12.4 MB | 465.3% | 7.12 | magick png:compression-level=9 |
| demo-large-photo.jpg | squoosh | avif | smaller | 221.5 KB | 8.1% | 0.70 | squoosh avif quality=37 speed=8 subsample=1 |
| demo-large-photo.jpg | squoosh | avif | balanced | 379.2 KB | 13.9% | 1.21 | squoosh avif quality=48 speed=6 subsample=1 |
| demo-large-photo.jpg | squoosh | avif | best | 763.0 KB | 28.0% | 11.98 | squoosh avif quality=62 speed=4 subsample=1 |
| demo-large-photo.jpg | squoosh | webp | smaller | 544.9 KB | 20.0% | 1.66 | squoosh webp quality=68 method=6 |
| demo-large-photo.jpg | squoosh | webp | balanced | 761.7 KB | 28.0% | 1.77 | squoosh webp quality=78 method=6 |
| demo-large-photo.jpg | squoosh | webp | best | 1.30 MB | 48.7% | 2.31 | squoosh webp quality=86 method=6 |
| demo-large-photo.jpg | squoosh | jpeg | smaller | 741.7 KB | 27.2% | 0.89 | squoosh mozjpeg quality=70 |
| demo-large-photo.jpg | squoosh | jpeg | balanced | 1.14 MB | 42.7% | 1.27 | squoosh mozjpeg quality=80 |
| demo-large-photo.jpg | squoosh | jpeg | best | 1.79 MB | 67.4% | 1.98 | squoosh mozjpeg quality=88 |
| demo-large-photo.jpg | squoosh | png | balanced | 11.9 MB | 449.1% | 9.53 | squoosh oxipng level=2 (lossless, same pixels at every preset) |
| demo-artwork.jpg | sharp | avif | smaller | 214.1 KB | 7.5% | 0.96 | avif q=50 effort=4 4:2:0 |
| demo-artwork.jpg | sharp | avif | balanced | 314.4 KB | 11.0% | 3.73 | avif q=60 effort=6 4:2:0 |
| demo-artwork.jpg | sharp | avif | best | 438.7 KB | 15.4% | 5.57 | avif q=70 effort=8 4:2:0 |
| demo-artwork.jpg | sharp | webp | smaller | 268.5 KB | 9.4% | 0.84 | webp q=68 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | webp | balanced | 352.4 KB | 12.3% | 0.88 | webp q=78 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | webp | best | 556.3 KB | 19.5% | 1.01 | webp q=86 effort=6 smartSubsample |
| demo-artwork.jpg | sharp | jpeg | smaller | 334.8 KB | 11.7% | 0.34 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | jpeg | balanced | 453.7 KB | 15.9% | 0.40 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | jpeg | best | 628.3 KB | 22.0% | 0.51 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-artwork.jpg | sharp | png | smaller | 1.66 MB | 59.5% | 1.22 | png palette q=75 effort=7 (lossy) |
| demo-artwork.jpg | sharp | png | balanced | 4.89 MB | 175.3% | 0.93 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-artwork.jpg | sharp | png | best | 4.89 MB | 175.3% | 0.93 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-artwork.jpg | cwebp | webp | smaller | 268.5 KB | 9.4% | 0.85 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-artwork.jpg | cwebp | webp | balanced | 352.4 KB | 12.3% | 0.91 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-artwork.jpg | cwebp | webp | best | 556.3 KB | 19.5% | 1.03 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-artwork.jpg | cjpeg | jpeg | smaller | 437.2 KB | 15.3% | 0.26 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | cjpeg | jpeg | balanced | 551.4 KB | 19.3% | 0.21 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | cjpeg | jpeg | best | 737.5 KB | 25.8% | 0.20 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-artwork.jpg | imagemagick | avif | smaller | 217.3 KB | 7.6% | 0.37 | magick -quality 50 |
| demo-artwork.jpg | imagemagick | avif | balanced | 323.0 KB | 11.3% | 0.34 | magick -quality 60 |
| demo-artwork.jpg | imagemagick | avif | best | 452.4 KB | 15.9% | 0.37 | magick -quality 70 |
| demo-artwork.jpg | imagemagick | webp | smaller | 278.1 KB | 9.7% | 0.39 | magick -quality 68 |
| demo-artwork.jpg | imagemagick | webp | balanced | 360.2 KB | 12.6% | 0.41 | magick -quality 78 |
| demo-artwork.jpg | imagemagick | webp | best | 540.7 KB | 18.9% | 0.45 | magick -quality 86 |
| demo-artwork.jpg | imagemagick | jpeg | smaller | 558.4 KB | 19.6% | 0.12 | magick -quality 70 |
| demo-artwork.jpg | imagemagick | jpeg | balanced | 721.9 KB | 25.3% | 0.13 | magick -quality 80 |
| demo-artwork.jpg | imagemagick | jpeg | best | 1000.0 KB | 35.0% | 0.13 | magick -quality 88 |
| demo-artwork.jpg | imagemagick | png | balanced | 4.87 MB | 174.8% | 1.40 | magick png:compression-level=9 |
| demo-artwork.jpg | squoosh | avif | smaller | 121.7 KB | 4.3% | 0.23 | squoosh avif quality=37 speed=8 subsample=1 |
| demo-artwork.jpg | squoosh | avif | balanced | 190.1 KB | 6.7% | 0.71 | squoosh avif quality=48 speed=6 subsample=1 |
| demo-artwork.jpg | squoosh | avif | best | 333.5 KB | 11.7% | 5.53 | squoosh avif quality=62 speed=4 subsample=1 |
| demo-artwork.jpg | squoosh | webp | smaller | 259.3 KB | 9.1% | 0.76 | squoosh webp quality=68 method=6 |
| demo-artwork.jpg | squoosh | webp | balanced | 334.7 KB | 11.7% | 0.85 | squoosh webp quality=78 method=6 |
| demo-artwork.jpg | squoosh | webp | best | 514.9 KB | 18.0% | 1.00 | squoosh webp quality=86 method=6 |
| demo-artwork.jpg | squoosh | jpeg | smaller | 334.8 KB | 11.7% | 0.52 | squoosh mozjpeg quality=70 |
| demo-artwork.jpg | squoosh | jpeg | balanced | 515.4 KB | 18.1% | 0.66 | squoosh mozjpeg quality=80 |
| demo-artwork.jpg | squoosh | jpeg | best | 720.5 KB | 25.2% | 0.77 | squoosh mozjpeg quality=88 |
| demo-artwork.jpg | squoosh | png | balanced | 4.84 MB | 173.7% | 3.05 | squoosh oxipng level=2 (lossless, same pixels at every preset) |
| demo-device-screen.png | sharp | avif | smaller | 69.9 KB | 4.4% | 0.30 | avif q=50 effort=4 4:2:0 |
| demo-device-screen.png | sharp | avif | balanced | 98.1 KB | 6.2% | 0.79 | avif q=60 effort=6 4:2:0 |
| demo-device-screen.png | sharp | avif | best | 134.5 KB | 8.5% | 1.43 | avif q=70 effort=8 4:2:0 |
| demo-device-screen.png | sharp | webp | smaller | 114.0 KB | 7.2% | 4.93 | webp q=68 effort=6 smartSubsample |
| demo-device-screen.png | sharp | webp | balanced | 139.0 KB | 8.8% | 4.63 | webp q=78 effort=6 smartSubsample |
| demo-device-screen.png | sharp | webp | best | 189.0 KB | 11.9% | 4.59 | webp q=86 effort=6 smartSubsample |
| demo-device-screen.png | sharp | jpeg | smaller | 135.6 KB | 8.6% | 0.09 | mozjpeg q=70 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | jpeg | balanced | 172.7 KB | 10.9% | 0.10 | mozjpeg q=80 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | jpeg | best | 224.4 KB | 14.2% | 0.13 | mozjpeg q=88 progressive trellis optimiseScans |
| demo-device-screen.png | sharp | png | smaller | 407.2 KB | 25.7% | 1.07 | png palette q=75 effort=7 (lossy) |
| demo-device-screen.png | sharp | png | balanced | 1.42 MB | 91.9% | 0.32 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-device-screen.png | sharp | png | best | 1.42 MB | 91.9% | 0.32 | png lossless compressionLevel=9 adaptiveFiltering |
| demo-device-screen.png | cwebp | webp | smaller | 114.0 KB | 7.2% | 4.65 | cwebp -q 68 -m 6 -sharp_yuv |
| demo-device-screen.png | cwebp | webp | balanced | 139.0 KB | 8.8% | 4.65 | cwebp -q 78 -m 6 -sharp_yuv |
| demo-device-screen.png | cwebp | webp | best | 189.0 KB | 11.9% | 5.00 | cwebp -q 86 -m 6 -sharp_yuv |
| demo-device-screen.png | cjpeg | jpeg | smaller | 164.6 KB | 10.4% | 0.09 | libjpeg-turbo cjpeg -quality 70 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | cjpeg | jpeg | balanced | 199.5 KB | 12.6% | 0.07 | libjpeg-turbo cjpeg -quality 80 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | cjpeg | jpeg | best | 253.9 KB | 16.0% | 0.07 | libjpeg-turbo cjpeg -quality 88 -optimize -progressive, decoded through ImageMagick PPM |
| demo-device-screen.png | imagemagick | avif | smaller | 68.8 KB | 4.3% | 0.23 | magick -quality 50 |
| demo-device-screen.png | imagemagick | avif | balanced | 98.7 KB | 6.2% | 0.21 | magick -quality 60 |
| demo-device-screen.png | imagemagick | avif | best | 137.2 KB | 8.7% | 0.22 | magick -quality 70 |
| demo-device-screen.png | imagemagick | webp | smaller | 117.1 KB | 7.4% | 0.15 | magick -quality 68 |
| demo-device-screen.png | imagemagick | webp | balanced | 140.2 KB | 8.9% | 0.15 | magick -quality 78 |
| demo-device-screen.png | imagemagick | webp | best | 186.9 KB | 11.8% | 0.16 | magick -quality 86 |
| demo-device-screen.png | imagemagick | jpeg | smaller | 169.9 KB | 10.7% | 0.05 | magick -quality 70 |
| demo-device-screen.png | imagemagick | jpeg | balanced | 207.9 KB | 13.1% | 0.05 | magick -quality 80 |
| demo-device-screen.png | imagemagick | jpeg | best | 266.9 KB | 16.8% | 0.05 | magick -quality 88 |
| demo-device-screen.png | imagemagick | png | balanced | 1.42 MB | 91.7% | 0.90 | magick png:compression-level=9 |
| demo-device-screen.png | squoosh | avif | smaller | 44.0 KB | 2.8% | 0.09 | squoosh avif quality=37 speed=8 subsample=1 |
| demo-device-screen.png | squoosh | avif | balanced | 62.2 KB | 3.9% | 0.28 | squoosh avif quality=48 speed=6 subsample=1 |
| demo-device-screen.png | squoosh | avif | best | 103.4 KB | 6.5% | 1.71 | squoosh avif quality=62 speed=4 subsample=1 |
| demo-device-screen.png | squoosh | webp | smaller | 111.3 KB | 7.0% | 4.21 | squoosh webp quality=68 method=6 |
| demo-device-screen.png | squoosh | webp | balanced | 134.5 KB | 8.5% | 3.93 | squoosh webp quality=78 method=6 |
| demo-device-screen.png | squoosh | webp | best | 182.0 KB | 11.5% | 3.98 | squoosh webp quality=86 method=6 |
| demo-device-screen.png | squoosh | jpeg | smaller | 135.9 KB | 8.6% | 0.13 | squoosh mozjpeg quality=70 |
| demo-device-screen.png | squoosh | jpeg | balanced | 192.0 KB | 12.1% | 0.17 | squoosh mozjpeg quality=80 |
| demo-device-screen.png | squoosh | jpeg | best | 251.0 KB | 15.8% | 0.22 | squoosh mozjpeg quality=88 |
| demo-device-screen.png | squoosh | png | balanced | 1.36 MB | 87.9% | 1.08 | squoosh oxipng level=2 (lossless, same pixels at every preset) |
