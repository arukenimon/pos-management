import { defineFlow, css } from '../scripts/lib/flow';
import fs from 'node:fs';
import path from 'node:path';
import type {Page} from 'playwright';
const url=process.env.DEMO_URL_TINDAHUB;
const runtime=process.env.TINDAHUB_DEMO_RUNTIME!;
const errors:string[]=[];
const frame=async(page:Page,name:string)=>{await page.screenshot({path:path.join(runtime,`${name}.png`)});};
export default defineFlow({
  name:'tindahub',viewport:{width:1920,height:1080},startUrl:url,
  backdrop:'tindahub.svg',strictPrepare:true,mutates:'isolated-video-database',
  ready:async page=>(await page.getByLabel('Email',{exact:true}).isVisible().catch(()=>false))||(await page.getByText('Revenue overview',{exact:true}).isVisible().catch(()=>false)),
  prepare:async page=>{
    errors.length=0;page.on('pageerror',e=>errors.push(e.message));
    if(await page.getByLabel('Email',{exact:true}).isVisible()) {
      await page.getByLabel('Email',{exact:true}).fill('demo-owner@example.test');
      await page.getByLabel('Password',{exact:true}).fill('DemoVideo123!');
      await page.getByRole('button',{name:'Sign in',exact:true}).click();
    }
    await page.waitForURL(/market-lane-demo\/?$/);
    await page.getByText('Revenue overview',{exact:true}).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(1200);
    if(await page.locator('html.dark').count()!==1)throw new Error('Expected the project dark theme.');
    await frame(page,'overview');
  },
  run:async ctx=>{
    const {page,focus,pause,moveAndClick:click,typeInto:type}=ctx;
    const o=(cluster:string,zoomScale=1.35)=>({cluster,zoomScale,travelMs:650,hoverMs:120});
    await pause(700);
    await focus(css('[aria-labelledby="revenue-heading"]'),'Revenue overview',o('overview',1.2));await pause(1700);
    await click('Analytics','Open analytics',{zoom:false,travelMs:650});
    await page.getByRole('heading',{name:'Analytics',exact:true}).waitFor();await pause(950);
    await click('7 days','Compare seven days',o('analytics',1.3));await page.waitForURL(/period=7/);await pause(1600);
    await frame(page,'analytics');
    await click('Inventory','Browse inventory',{zoom:false,travelMs:550});
    await click('All products','Open inventory',{zoom:false,travelMs:550});
    await page.getByRole('heading',{name:'Inventory',exact:true}).waitFor();await pause(700);
    await type('Search products','Coffee','Find inventory',o('inventory',1.3));
    await page.waitForURL(current=>current.searchParams.get('search')==='Coffee');
    await page.getByText('Orange Juice',{exact:true}).waitFor({state:'hidden'});
    await page.getByText('Iced Coffee',{exact:true}).waitFor();
    await focus('Iced Coffee','Inventory result',o('inventory',1.3));await pause(1100);await frame(page,'inventory');
    await click('Point of sale','Open checkout',{zoom:false,travelMs:650});
    await page.getByRole('heading',{name:'Point of Sale',exact:true}).waitFor();await pause(700);
    await type('Search products or scan barcode','Iced','Find coffee',o('catalog',1.28));await pause(350);
    await click(page.getByRole('button').filter({has:page.getByText('Iced Coffee',{exact:true})}),'Choose coffee',o('catalog',1.28));
    await page.getByRole('dialog').waitFor();
    await click(page.getByRole('dialog').getByRole('button').filter({hasText:'Medium'}),'Choose medium',o('catalog',1.28));await pause(550);
    await click(page.getByRole('button').filter({has:page.getByText('Sea Salt Chips',{exact:true})}),'Add chips',o('catalog',1.28));await pause(550);
    await type('Cash received','200','Cash received',o('payment',1.35));await pause(700);await frame(page,'checkout');
    const checkout=page.waitForResponse(r=>r.url().includes('/pos/checkout')&&r.request().method()==='POST');
    await click(page.getByRole('button',{name:/Complete Sale/}),'Complete sale',o('payment',1.35));
    const response=await checkout;if(!response.ok()&&response.status()!==302)throw new Error(`Checkout failed: ${response.status()}`);
    await page.getByText('Sale completed successfully!',{exact:true}).waitFor();await pause(850);
    await click('Sales','Open sales',{zoom:false,travelMs:550});
    await page.getByRole('heading',{name:'Sales',exact:true}).waitFor();
    await click(page.getByRole('link',{name:'View',exact:true}).first(),'View completed sale',{zoom:false,travelMs:550});
    await page.getByRole('heading',{name:'Payment Summary',exact:true}).waitFor();
    await focus(page.getByRole('heading',{name:'Payment Summary',exact:true}).locator('..'),'Sale receipt',o('receipt',1.2));await pause(1900);
    await frame(page,'receipt');
    if(!await page.getByText('Iced Coffee',{exact:true}).isVisible())throw new Error('Receipt is missing coffee.');
    if(!await page.getByText('Sea Salt Chips',{exact:true}).isVisible())throw new Error('Receipt is missing chips.');
    const summary=await page.getByRole('heading',{name:'Payment Summary',exact:true}).locator('..').textContent();
    if(!summary?.includes('140.00')||!summary.includes('200.00')||!summary.includes('60.00'))throw new Error(`Unexpected receipt values: ${summary}`);
    if(errors.length)throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(runtime,'browser-check.json'),JSON.stringify({errors,checkoutStatus:response.status(),receiptURL:page.url(),verifiedItems:['Iced Coffee · Medium','Sea Salt Chips'],expectedTotal:140,cashReceived:200,expectedChange:60},null,2));
  }
});
