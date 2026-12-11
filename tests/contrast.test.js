import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const css = readFileSync('client/src/style.css', 'utf8').replace(/['"]/g, '')
function luminance(hex) {
  const channels = hex
    .match(/[0-9a-f]{2}/gi)
    .map((x) => parseInt(x, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
}
test('theme text and semantic colors meet 4.5:1 against the card surface', () => {
  for (const selector of [':root {', ':root[data-theme=light] {']) {
    const start = css.indexOf(selector)
    assert.ok(start >= 0, 'Palette present: ' + selector)
    const variables = css.slice(start, css.indexOf('}', start))
    function color(name) {
      const match = variables.match(new RegExp('--' + name + ':\\s*#([0-9a-f]{3,6})', 'i'))
      assert.ok(match, name)
      const hex = match[1]
      return hex.length === 3
        ? hex
            .split('')
            .map((x) => x + x)
            .join('')
        : hex
    }
    for (const name of ['text', 'muted', 'green', 'pink', 'purple', 'amber']) {
      const foreground = luminance(color(name)),
        background = luminance(color('surface'))
      assert.ok(
        (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05) >=
          4.5,
        name + ' contrast on ' + selector,
      )
    }
  }
})
