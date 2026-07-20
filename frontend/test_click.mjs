import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  // Log all console messages
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));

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
    
    // Click 'New Game'
    const newGameBtn = await page.waitForSelector('button:has-text("New Game")');
    await newGameBtn.click();

    console.log('Waiting for game page...');
    await page.waitForURL('**/game/*');
    await page.waitForTimeout(2000); 

    // Click an empty square (e4) first to see if onSquareClick fires
    console.log('Clicking e4 (empty square)...');
    await page.click('[data-square="e4"]');
    await page.waitForTimeout(1000);
    
  } catch (e) {
    console.error('Script Error:', e);
  } finally {
    await browser.close();
  }
})();
