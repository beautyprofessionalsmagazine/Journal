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
