import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  page.on('console', msg => {
    console.log(`BROWSER CONSOLE: ${msg.type()} ${msg.text()}`);
  });

  try {
    // 1. Go to login page
    await page.goto('http://localhost:3000/login');
    console.log("Navigated to login");

    // 2. Fill login
    await page.fill('input[name="email"]', 'test_1784010025@test.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    console.log("Submitted login");

    // 3. Wait for dashboard
    await page.waitForURL('http://localhost:3000/dashboard', { timeout: 10000 });
    console.log("On dashboard");

    // 4. Create new game
    await page.click('text="New Game"');
    console.log("Clicked New Game");

    // 5. Wait for game page
    await page.waitForURL('**/game/*', { timeout: 10000 });
    console.log("On game page: " + page.url());

    // Wait for the board to load
    await page.waitForSelector('div[data-square="e2"]', { timeout: 10000 });
    console.log("Board loaded");
    
    await page.waitForTimeout(2000);

    // Read the debug info!
    const turn = await page.locator('text=Turn:').innerText();
    const fen = await page.locator('text=FEN:').innerText();
    const status = await page.locator('text=activeGame status:').innerText();
    console.log(`\n--- DEBUG INFO BEFORE MOVE ---`);
    console.log(turn);
    console.log(fen);
    console.log(status);
    console.log(`------------------------------\n`);

    // Click on e2
    console.log("Clicking on e2...");
    await page.click('div[data-square="e2"]');
    await page.waitForTimeout(1000);

    // Click on e4
    console.log("Clicking on e4...");
    await page.click('div[data-square="e4"]');
    await page.waitForTimeout(2000);

    const dbgMove = await page.locator('#debug-moves').innerText();
    console.log(`\n--- DEBUG INFO AFTER CLICK MOVE ---`);
    console.log("Move output:", dbgMove);
    console.log(`-----------------------------------\n`);

    // Try Drag and Drop
    console.log("Trying Drag and Drop from d2 to d4...");
    const d2 = await page.$('div[data-square="d2"]');
    const d4 = await page.$('div[data-square="d4"]');
    if (d2 && d4) {
      const d2Box = await d2.boundingBox();
      const d4Box = await d4.boundingBox();
      
      if (d2Box && d4Box) {
        const d2X = d2Box.x + d2Box.width / 2;
        const d2Y = d2Box.y + d2Box.height / 2;
        const d4X = d4Box.x + d4Box.width / 2;
        const d4Y = d4Box.y + d4Box.height / 2;
        
        await page.mouse.move(d2X, d2Y);
        await page.mouse.down();
        await page.mouse.move(d2X, d4Y, { steps: 10 });
        await page.mouse.up();
      }
    }
    await page.waitForTimeout(2000);

    const dbgMove2 = await page.locator('#debug-moves').innerText();
    console.log(`\n--- DEBUG INFO AFTER DRAG MOVE ---`);
    console.log("Move output:", dbgMove2);
    console.log(`-----------------------------------\n`);

  } catch (err) {
    console.error("Test failed:", err);
  } finally {
    await browser.close();
  }
})();
