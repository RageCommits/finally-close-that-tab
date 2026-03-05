# Extension Icons

The current icon files are SVG placeholders copied as .png extensions.

For production use, convert the icon.svg file to actual PNG files at these sizes:
- icon-16.png (16x16 pixels)
- icon-32.png (32x32 pixels)
- icon-48.png (48x48 pixels)
- icon-128.png (128x128 pixels)

You can use online tools like:
- https://cloudconvert.com/svg-to-png
- https://www.iloveimg.com/
- Or use ImageMagick: `convert -background none icon.svg -resize 128x128 icon-128.png`

## Icon Design

The icon represents:
- A browser tab (rectangle with dots)
- An X mark (closing/archiving)
- An archive box at the bottom

Color scheme: #007bff (primary blue) with white elements
