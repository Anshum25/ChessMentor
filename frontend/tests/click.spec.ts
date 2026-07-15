import { test, expect } from '@playwright/test';

test('click to move', async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/login');
  await page.fill('input[type="email"]', 'test_1784010025@test.com');
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');
  
  await page.waitForURL('**/dashboard');
  await page.click('text=New Game');
  
  await page.waitForSelector('[data-square="e2"]');
  console.log('Board loaded');
  
  // Try click to move
  await page.click('[data-square="e2"]');
  await page.waitForTimeout(500);
  await page.click('[data-square="e4"]');
  
  await page.waitForTimeout(2000);
  
  // Check if pawn is now on e4
  const pieceOnE4 = await page.$('[data-square="e4"] svg, [data-square="e4"] img');
  if (pieceOnE4) {
    console.log('SUCCESS_CLICK_MOVE');
  } else {
    console.log('FAILED_CLICK_MOVE');
  }
});
