'use strict';
// Run against the official generated files in the unprivileged PR build job.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');


const config = JSON.parse(fs.readFileSync('app.config.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('dist/dependency-manifest.json', 'utf8').replace(/^\uFEFF/, ''));
const license = fs.readFileSync('LICENSE', 'utf8').replace(/\r\n/g, '\n').trimEnd();

async function main() {
  const results = path.resolve(__dirname, '..', 'test-results', 'mobile-help');
  fs.mkdirSync(results, { recursive: true });
  const browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL});
  try {
    for (const file of ['dist/index.html', 'dist/index.self-extract.html', 'media-inspector.html']) {
      for (const language of ['ja', 'en']) {
        for (const [width, height] of [[1360, 900], [601, 568], [600, 568], [360, 640], [390, 844], [320, 568], [393, 252]]) {
          const context = await browser.newContext({ viewport: { width, height }, locale: language, reducedMotion: 'reduce' });
          const page = await context.newPage();
          const errors = [], requests = [];
          page.on('pageerror', error => errors.push(error.message));
          page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
          page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
          const label = `${file} ${language} ${width}x${height}`;
          try {
            await page.goto(pathToFileURL(path.resolve(__dirname, '..', file)).href);
            await page.locator('#helpButton').waitFor();
            if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#languageButton').click();
            assert.equal(await page.locator('.brand h1').textContent(), 'Media Inspector', label);
            assert.equal(await page.locator('#footerVersion').textContent(), 'v' + config.version, label);
            assert.equal(await page.locator('footer a').getAttribute('href'), 'https://github.com/ttomohisa/htmlapps-media-inspector', label);
            if(file==='dist/index.html'&&[1360,320,360,390].includes(width))await page.screenshot({path:path.join(results,`main-${language}-${width}.png`)});
            assert.equal(await page.locator('[data-i18n="localOnly"]').textContent(), language === 'en' ? 'Fully local processing' : '完全ローカル処理', label);
            assert.equal(await page.locator('.privacy-chip svg[aria-hidden="true"]').count(), 1, label + ': decorative shield');
            assert.match(await page.locator('.privacy-chip svg path').first().getAttribute('d'), /^M12 3 /, label + ': shield outline');
            assert.equal(await page.locator('#intake > .privacy-chip').isVisible(), true, label + ': local processing note by file picker');
            assert.ok(await page.locator('.privacy-chip').evaluate(el => {
              const box = el.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(el.querySelector('[data-i18n="localOnly"]'));
              return box.left >= 0 && box.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1
                && [...range.getClientRects()].every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1);
            }), label + ': badge text fits');
            assert.equal(await page.locator('footer').isVisible(), page.viewportSize().width > 820, label);
            assert.equal(await page.locator('.mobile-nav').isVisible(), false, label + ': report actions wait for a file');

            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': page width');

            await page.locator('#helpButton').click();
            const body = page.locator('#helpDialog .dialog-body');
            await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
            const finalItem = body.locator('> :last-child');
            const finalBox = await finalItem.boundingBox(), bodyBox = await body.boundingBox();
            assert.ok(finalBox && bodyBox && finalBox.y >= 0 && finalBox.y + finalBox.height <= height && finalBox.y >= bodyBox.y - 1 && finalBox.y + finalBox.height <= bodyBox.y + bodyBox.height + 1, label + ': final Help item reachable');
            assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': Help width');
            const headerBox = await page.locator('#helpDialog .dialog-head').boundingBox();
            assert.ok(headerBox && headerBox.y >= 0 && headerBox.y + headerBox.height <= height, label + ': header visible');
            if (file === 'dist/index.html' && [1360, 320].includes(width)) {
              await page.screenshot({ path: path.join(results, `help-${language}-${width}.png`) });
            }
            const about = body.locator('.build-details');
            const aboutToggle = about.locator(':scope > summary');
            assert.equal(await aboutToggle.innerText(), language === 'en' ? 'About this app' : 'アプリ情報');
            assert.equal(await about.evaluate(el => el.open), false);
            await aboutToggle.press('Enter');
            assert.equal(await page.locator('#buildVersion').innerText(), config.version);
            assert.equal(await page.locator('#builtAt').innerText(), manifest.generatedAtUtc.slice(0, 16).replace('T', ' ') + ' UTC');
            await about.locator('.license-details summary').first().press('Enter');
            assert.equal(await page.locator('#appLicenseText').innerText(), license);
            await about.locator('.license-details summary').last().press('Enter');
            assert.match(await about.locator('.license-details').last().innerText(), /FFmpeg WebAssembly.*LGPL-2\.1-or-later/s);
            assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': expanded license width');
            if (file === 'dist/index.html' && [1360, 320].includes(width)) {
              await aboutToggle.scrollIntoViewIfNeeded();
              await page.screenshot({ path: path.join(results, `about-${language}-${width}.png`) });
            }
            await about.locator('.license-details summary').last().press('Enter');
            await about.locator('.license-details summary').first().press('Enter');
            await aboutToggle.press('Enter');
            const dialogBox = await page.locator('#helpDialog').boundingBox();
            assert.ok(dialogBox.y > 1, label + ': top coordinate is genuine backdrop');
            const beforeScroll = await page.evaluate(() => scrollY);
            await page.mouse.move(2, 1);
            await page.mouse.wheel(0, 400);
            await page.waitForTimeout(100);
            assert.equal(await page.evaluate(() => scrollY), beforeScroll, label + ': background locked');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': Escape');
            await page.locator('#helpButton').click();
            await page.locator('#helpClose').click();
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': reopen and Close');
            await page.locator('#helpButton').click();
            await page.mouse.click(2, 1);
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': backdrop');
            assert.deepEqual(errors, [], label + ': console errors');
            assert.deepEqual(requests, [], label + ': external runtime requests');
            console.log('PASS ' + label);
          } catch (error) {
            await page.screenshot({ path: path.join(results, `failure-${file.replace(/[^a-z0-9]/gi, '-')}-${language}-${width}x${height}.png`) }).catch(() => {});
            throw error;
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
