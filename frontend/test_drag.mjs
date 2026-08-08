import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  // Log all console messages
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err));
  page.on('requestfailed', request => console.log('REQUEST FAILED:', request.url(), request.failure().errorText));

  // Handle dialogs (like window.alert)
  page.on('dialog', async dialog => {
    console.log('DIALOG OPENED:', dialog.message());
    await dialog.accept();
  });

  try {
    console.log('Navigating to login...');
    await page.goto('http://localhost:3000/login');
    
    // Login
    await page.fill('input[type="email"]', 'test@test.com');
    await page.fill('input[type="password"]', 'password');
    await page.click('button[type="submit"]');
    
    console.log('Waiting for dashboard...');
    await page.waitForURL('**/dashboard');
    console.log('On dashboard.');
    
    // Click 'New Game'
    const newGameBtn = await page.waitForSelector('button:has-text("New Game")');
    await newGameBtn.click();

    console.log('Waiting for game page...');
    await page.waitForURL('**/game/*');
    console.log('On game page.');

    await page.waitForTimeout(2000); // Wait for board to render

    // Try dragging e2 to e4
    console.log('Dragging e2 to e4...');
    const source = await page.locator('[data-square="e2"]');
    const target = await page.locator('[data-square="e4"]');
    
    await source.dragTo(target);

    await page.waitForTimeout(2000);
    
    // Check if there is any toast
    const toasts = await page.$$eval('[data-sonner-toast]', els => els.map(e => e.textContent));
    console.log('Toasts:', toasts);
    
  } catch (e) {
    console.error('Script Error:', e);
  } finally {
    await browser.close();
  }
})();
