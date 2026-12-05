import {execFileSync} from "node:child_process";
import type {SitePageLayout,SectionType} from "../../features/site-layout/lib/registry";
import {test,expect} from '@playwright/test';
const widths=[320,375,768,1024,1440];
test.use({reducedMotion:'reduce'});
async function login(page: import('@playwright/test').Page) {
 await page.goto('/admin/login',{waitUntil:'domcontentloaded'}); await page.getByLabel('Пароль',{exact:true}).fill('journal-local-review');
 await page.getByRole('button',{name:'Войти',exact:true}).click(); await expect(page).toHaveURL(/\/admin$/);
}
test('category dropdown keeps captions horizontal and nested options reachable',async({page})=>{
 await login(page);
 for(const width of widths){
  await page.setViewportSize({width,height:950}); await page.goto('/admin/articles',{waitUntil:'domcontentloaded'});
  await page.getByRole('combobox',{name:'Категория',exact:true}).click();
  const all=page.getByRole('option',{name:'Все категории',exact:true});
  if(width>=768){await page.getByRole('option',{name:'Fashion',exact:true}).hover(); await expect(page.locator('.bpm-select-cascade')).toBeVisible();}
  await expect(all).toBeVisible();
  const size=await all.boundingBox(); expect(size!.height).toBeLessThan(100);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:`test-results/velvet-controls/dropdown-${width}.png`}); await page.keyboard.press('Escape');
 }
});
test('typography specimen and interactive layout cards',async({page})=>{
 await login(page); await page.goto('/admin/site-layout?view=typography',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.typography-complete .type-sample-label')).toHaveCount(5);
 await page.getByRole('combobox',{name:'Главный экран',exact:true}).click();
 await expect(page.getByRole('option',{name:'Piazzolla',exact:true}).locator('span').first()).toBeVisible();
 await page.keyboard.press('Escape');
 await page.goto('/admin/site-layout',{waitUntil:'domcontentloaded'});
 const inspector=page.locator('#composer-inspector');
 await inspector.getByRole('button',{name:'Макет',exact:true}).click();
 await inspector.getByRole('button',{name:'Выбрать макет раздела'}).click();
 await expect(page.locator('dialog[open] .composer-layout-choice')).toHaveCount(3);
 await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:'Переместить выше'})).toHaveCount(0);
});
test('article manual views are edited inside the segmented control',async({page})=>{
 await login(page);await page.goto('/admin/articles/create',{waitUntil:'domcontentloaded'});
 const views=page.locator('.article-editor-views');
 await views.getByRole('button',{name:/Вручную/}).click();
 await views.getByRole('button',{name:/Вручную/}).click();
 await views.getByRole('textbox',{name:'Заданные просмотры'}).fill('1234');
 await page.keyboard.press('Enter');await expect(views.getByRole('button',{name:/Вручную/})).toContainText('1');
 await expect(page.locator('input[name="manualViews"]')).toHaveValue('1234');
 await expect(page.locator('input[name="manualViews"]')).toHaveAttribute('type','hidden');
});

test('category creation expands inline and RGB inheritance is available',async({page})=>{
 await login(page); await page.goto('/admin/articles/categories',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.category-ribbon-workspace')).toBeVisible();
 await page.getByRole('button',{name:'Новая категория',exact:true}).click();
 await expect(page.getByLabel('Название категории',{exact:true})).toBeVisible();
 await page.getByLabel('Название категории',{exact:true}).fill('Unsaved local review');
 await page.keyboard.press('Escape'); await expect(page.getByLabel('Название категории',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Добавить подкатегорию',exact:true}).click();
 await expect(page.getByLabel('Название подкатегории',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Отменить добавление'}).click();
 await expect(page.getByLabel('Произвольный RGB цвет')).toHaveAttribute('type','color');
 await expect(page.getByText('Предпросмотр',{exact:true})).toHaveCount(0);
});

test('alternate homepage compositions reflow in the real authenticated preview',async({page})=>{
 const {DEFAULT_LAYOUT,SECTION_REGISTRY}=JSON.parse(execFileSync(process.execPath,['--import','./scripts/test-resolve-hooks.mjs','--input-type=module','-e','import {DEFAULT_LAYOUT,SECTION_REGISTRY} from "./features/site-layout/lib/registry.ts"; console.log(JSON.stringify({DEFAULT_LAYOUT,SECTION_REGISTRY}));'],{encoding:'utf8'})) as {DEFAULT_LAYOUT:SitePageLayout;SECTION_REGISTRY:Record<SectionType,{variants:string[]}>};
 await login(page);await page.goto('/admin/site-layout',{waitUntil:'domcontentloaded'});
 const frame=page.frameLocator('iframe[title="Главная live preview"]');
 await expect(frame.locator('.velvet-opening')).toBeVisible();
 await page.goto('/admin/site-layout/preview?page=home',{waitUntil:'domcontentloaded'});
 for(const width of widths){
  await page.setViewportSize({width,height:1000});
  for(const option of [1,2]){
   const layout=structuredClone(DEFAULT_LAYOUT);
   for(const section of layout.sections)section.variant=SECTION_REGISTRY[section.type].variants[option];
   await expect(async()=>{
    await page.evaluate(layout=>window.postMessage({type:'journal-layout-update',layout,editing:false},location.origin),layout);
    await expect(page.locator(`.section-hero.variant-${layout.sections[0].variant}`)).toBeVisible({timeout:500});
   }).toPass({timeout:15000});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
   for(const selector of ['.velvet-opening h1','.velvet-opening-deck','.personal-letter > .bpm-action']){
    const box=await page.locator(selector).boundingBox();expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width+1);
   }
   if(width<=760)expect(await page.locator('.personal-letter > .bpm-action').evaluate(e=>e.getBoundingClientRect().width)).toBeGreaterThan(140);
   await page.evaluate(async()=>{await document.fonts.ready;for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo({top:y,behavior:'instant'});await new Promise(resolve=>setTimeout(resolve,30));}scrollTo({top:0,behavior:'instant'});});
   await page.screenshot({path:`test-results/velvet-controls/variants-${option}-${width}.png`,fullPage:true});
  }
 }
});

for(const width of [320,375,768,1024,1440])test(`remaining admin controls reflow at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await login(page);
 for(const [name,route] of [['categories','/admin/articles/categories'],['typography','/admin/site-layout?view=typography'],['navigation','/admin/site-layout?view=navigation'],['distributors','/admin/distributors'],['subscriptions','/admin/subscriptions'],['editor','/admin/articles/create']]){
  await page.goto(route,{waitUntil:'domcontentloaded'});await expect(page.locator('h1')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} at ${width}`).toBe(true);
  if(name==='distributors'||name==='subscriptions'){
   const input=page.locator('.workspace-search input:not([type="hidden"])').first();const button=page.locator('.workspace-search > button[type="submit"]');
   if(await input.count() && await button.count()){
    const a=await input.boundingBox(),b=await button.boundingBox();
    if(a&&b&&Math.abs(a.y-b.y)<50)expect(Math.abs(a.y+a.height/2-b.y-b.height/2)).toBeLessThan(2);
   }
  }
  if(width===320||width===1440)await page.screenshot({path:`test-results/velvet-controls/${name}-${width}.png`,fullPage:true});
 }
});
