import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const id = '0123456789abcdef01234567';
const complaint = {
  id, residentFirstName: 'Test', title: 'Leaking bathroom tap', description: 'The bathroom tap keeps leaking.',
  category: 'PLUMBING', location: 'Bathroom', roomNumberSnapshot: 'A-012',
  priority: 'MEDIUM', status: 'OPEN', createdAt: '2026-12-20T12:00:00Z',
  isOverdue: true, version: 0, history: [{ id: 'history-1', fromStatus: null, toStatus: 'OPEN', note: 'Complaint submitted.', createdAt: '2026-12-20T12:00:00Z' }],
};
const communityRows = [
  { id: '1123456789abcdef01234567', category: 'ELECTRICAL', status: 'OPEN', priority: 'HIGH', createdAt: '2026-12-21T12:00:00Z', communitySummary: 'A corridor light needs repair.', isMine: false, isOverdue: false },
  { id, category: 'PLUMBING', status: 'OPEN', priority: 'MEDIUM', createdAt: complaint.createdAt, communitySummary: null, isMine: true, isOverdue: true },
];
for (const width of [320, 360, 390, 768, 1024, 1440]) {
  test(`responsive pages at ${width}px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    let role: 'RESIDENT' | 'CARETAKER' | null = null;
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/me') && !role) {
        await route.fulfill({ status: 401, json: { error: { code: 'UNAUTHORIZED', message: 'Sign in to continue.' } } });
        return;
      }
      const data = path.endsWith('/auth/me') ? { user: { id, name: 'Test Resident', role, roomNumber: 'A-012' }, csrfToken: 'test' }
        : path.endsWith('/summary') ? { total: 1, OPEN: 1, IN_PROGRESS: 0, RESOLVED: 0, overdue: 0 }
        : path.endsWith('/complaints/community') ? communityRows : path.endsWith('/complaints') ? [complaint] : complaint;
      await route.fulfill({ json: { data, meta: { page: 1, pageSize: 20, total: 1 } } });
    });
    async function check(path: string, heading: string) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      await expect(page).toHaveTitle((path === '/' ? 'Home' : path === '/dashboard' ? 'Dashboard' : path.startsWith('/complaints/') && path !== '/complaints/new' ? 'Complaint details' : heading) + ' | Hostel Buddy');
      await expect(page.getByRole('status').filter({ hasText: 'Loading' })).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect.soft(audit.violations.map(({ id, description, nodes }) => ({ id, description, targets: nodes.map(node => node.target) })), path).toEqual([]);
      const controls = page.locator('a:not(.sr-only):visible, button:visible, input:visible, select:visible, textarea:visible');
      for (const control of await controls.all()) {
        const box = await control.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(44);
        expect(box?.width).toBeGreaterThanOrEqual(44);
      }
    }
    await check('/', 'A better place to live, together.');
    await expect(page.locator('img')).toHaveCount(0);
    await page.getByRole('button', { name: 'Resolved', exact: true }).click();
    await expect(page.getByText('The tap has been repaired. Complaint resolved.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign up', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Log in', exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Caretaker', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'A clearer view of your hostel.' })).toBeVisible();
    await page.getByRole('link', { name: 'Create caretaker account' }).click();
    await expect(page.getByRole('combobox', { name: 'Account role' })).toHaveValue('CARETAKER');
    await expect(page.getByLabel('Caretaker invitation code')).toBeVisible();
    await check('/login', 'Sign in');
    for (const name of ['Hostel Buddy', 'Account role', 'Email', 'Password', 'Sign in', 'Create an account']) {
      await page.keyboard.press('Tab');
      const focused = page.locator(':focus');
      await expect(focused).toBeVisible();
      const accessibleControl = name === 'Account role' ? page.getByRole('combobox', { name, exact: true }) : name === 'Email' || name === 'Password' ? page.getByLabel(name, { exact: true }) : page.getByRole(name === 'Sign in' ? 'button' : 'link', { name, exact: true });
      await expect(accessibleControl).toBeFocused();
      expect(await focused.evaluate(element => getComputedStyle(element).outlineStyle)).not.toBe('none');
    }
    await check('/register', 'Create an account');
    role = 'RESIDENT';
    await check('/dashboard', 'Community complaints');
    const cards = page.locator('.complaint-card');
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText('A corridor light needs repair.');
    await expect(cards.last()).toContainText('Plumbing complaint');
    await expect(cards.last()).toContainText('Medium priority');
    await expect(cards.last()).not.toContainText('A-012');
    await expect(cards.last()).not.toContainText('The bathroom tap keeps leaking.');
    const add = page.getByRole('link', { name: 'Add a complaint', exact: true });
    await add.hover();
    await expect(add.getByText('Add a complaint', { exact: true })).toHaveCSS('opacity', '1');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    const skipBox = await skip.boundingBox();
    expect(skipBox?.height).toBeGreaterThanOrEqual(44);
    expect(skipBox?.width).toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await page.getByRole('navigation').getByRole('link', { name: 'My complaints' }).click();
    await expect(page.getByRole('main')).toBeFocused();
    await check('/my-complaints', 'My complaints');
    await expect(page.getByText(complaint.title)).toBeVisible();
    await check('/complaints/new', 'New complaint');
    await check('/complaints/' + id, complaint.title);
    role = 'CARETAKER';
    await check('/dashboard', 'Dashboard');
    await expect(page.getByRole('heading', { name: 'Incoming complaints' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Leaking bathroom tap/ })).toContainText('Test');
    await page.getByRole('button', { name: 'Resolved', exact: true }).first().click();
    await expect(page.getByText('No recent complaints match this filter.')).toBeVisible();
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await page.getByRole('link', { name: /Leaking bathroom tap/ }).click();
    await expect(page.getByRole('heading', { name: complaint.title, exact: true })).toBeVisible();
    await check('/caretaker/complaints', 'Complaints');
    await expect(page.getByText(complaint.title)).toBeVisible();
    await check('/complaints/' + id, complaint.title);
    await expect(page.getByRole('button', { name: 'Save priority' })).toBeVisible();
  });
}


test('error, empty, update and enlarged-text accessibility states', async ({ page }) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(10_000);
  await page.setViewportSize({ width: 768, height: 900 });
  let role: 'CARETAKER' | null = null;
  let listState: 'empty' | 'error' = 'empty';
  let row = { ...complaint };
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/login') || (path.endsWith('/auth/me') && !role)) {
      await route.fulfill({ status: 401, json: { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password.' } } });
      return;
    }
    if (path.endsWith('/complaints') && listState === 'error') {
      await route.fulfill({ status: 500, json: { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } } });
      return;
    }
    if (route.request().method() === 'PATCH') {
      const input = route.request().postDataJSON();
      row = { ...row, ...input, version: row.version + 1 };
    }
    const data = path.endsWith('/auth/me') ? { user: { id, name: 'Test Caretaker', role }, csrfToken: 'test' }
      : path.endsWith('/complaints') ? [] : row;
    await route.fulfill({ json: { data, meta: { page: 1, pageSize: 20, total: 0 } } });
  });

  async function audit() {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
  }

  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill('test@example.test');
  await page.getByLabel('Password', { exact: true }).fill('invalid-password');
  await page.getByRole('button', { name: 'Sign in' }).press('Enter');
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password.');
  await audit();

  role = 'CARETAKER';
  await page.goto('/caretaker/complaints');
  await expect(page.getByText('No complaints found.')).toBeVisible();
  await audit();
  listState = 'error';
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Something went wrong.');
  await audit();

  await page.goto('/complaints/' + id);
  await page.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('HIGH');
  const save = page.getByRole('button', { name: 'Save priority' });
  await save.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Complaint updated.');
  await expect(save).toBeFocused();
  await page.getByRole('button', { name: 'Mark in progress' }).press('Enter');
  await expect(page.getByRole('status')).toBeFocused();
  await expect(page.getByLabel('Resolution note')).toBeVisible();
  await audit();
  await page.getByLabel('Resolution note').fill('Fixed the leaking tap.');
  await page.getByRole('button', { name: 'Resolve complaint' }).press('Enter');
  await expect(page.getByRole('status')).toBeFocused();
  await expect(page.getByText('Resolved', { exact: true })).toBeVisible();
  await audit();

  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
  await audit();
});

test('simple role sign-up and complaint dashboard workflow', async ({ page }) => {
  test.setTimeout(90_000);
  page.setDefaultTimeout(10_000);
  let role: 'RESIDENT' | 'CARETAKER' | null = null;
  let created = false;
  let registeredRole = '';
  let invitation = '';
  let selectedLoginRole = '';
  const submitted = { ...complaint, title: 'Broken study lamp', description: 'The study lamp beside the desk is broken.', communitySummary: 'A study lamp needs repair.', category: 'ELECTRICAL', location: 'Desk', residentFirstName: 'Asha' };
  const user = { id, name: 'Asha Resident', email: 'asha@example.test', roomNumber: 'A-012' };
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (path.endsWith('/auth/register')) {
      const input = route.request().postDataJSON();
      registeredRole = input.role;
      invitation = input.inviteCode;
      await route.fulfill({ status: 201, json: { data: { ...user, role: input.role } } });
      return;
    }
    if (path.endsWith('/auth/login')) {
      selectedLoginRole = route.request().postDataJSON().role;
      role = selectedLoginRole as 'RESIDENT' | 'CARETAKER';
      await route.fulfill({ json: { data: { user: { ...user, role }, csrfToken: 'test' } } });
      return;
    }
    if (path.endsWith('/auth/logout')) {
      role = null;
      await route.fulfill({ status: 204 });
      return;
    }
    if (path.endsWith('/auth/me') && !role) {
      await route.fulfill({ status: 401, json: { error: { code: 'UNAUTHORIZED', message: 'Sign in to continue.' } } });
      return;
    }
    if (path.endsWith('/complaints') && method === 'POST') {
      const input = route.request().postDataJSON();
      expect(input).toMatchObject({ title: submitted.title, category: submitted.category, location: submitted.location, communitySummary: submitted.communitySummary });
      created = true;
      await route.fulfill({ status: 201, json: { data: submitted } });
      return;
    }
    const data = path.endsWith('/auth/me') ? { user: { ...user, role }, csrfToken: 'test' }
      : path.endsWith('/summary') ? { total: Number(created), OPEN: Number(created), IN_PROGRESS: 0, RESOLVED: 0, overdue: 0 }
      : path.endsWith('/complaints/community') ? (created ? [{ id: submitted.id, category: submitted.category, status: submitted.status, priority: submitted.priority, createdAt: submitted.createdAt, communitySummary: submitted.communitySummary, isMine: true, isOverdue: false }] : []) : path.endsWith('/complaints') ? (created ? [submitted] : []) : submitted;
    await route.fulfill({ json: { data, meta: { page: 1, pageSize: 20, total: Number(created) } } });
  });

  await page.goto('/register?role=caretaker');
  await expect(page.getByRole('combobox', { name: 'Account role' })).toHaveValue('CARETAKER');
  await page.getByLabel('Name', { exact: true }).fill('Asha Caretaker');
  await page.getByLabel('Email', { exact: true }).fill('asha@example.test');
  await page.getByLabel('Caretaker invitation code').fill('example-private-code');
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/login\?role=caretaker/);
  expect(registeredRole).toBe('CARETAKER');
  expect(invitation).toBe('example-private-code');
  await expect(page.getByRole('combobox', { name: 'Account role' })).toHaveValue('CARETAKER');
  await page.getByLabel('Email', { exact: true }).fill('asha@example.test');
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Incoming complaints' })).toBeVisible();
  expect(selectedLoginRole).toBe('CARETAKER');

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Account role' }).selectOption('RESIDENT');
  await page.getByLabel('Email', { exact: true }).fill('asha@example.test');
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Community complaints' })).toBeVisible();
  await page.getByRole('link', { name: 'Add a complaint', exact: true }).click();
  await page.getByLabel('Title').fill(submitted.title);
  await page.getByRole('combobox', { name: 'Category' }).selectOption(submitted.category);
  await page.getByLabel('Location').fill(submitted.location);
  await page.getByLabel('Description').fill(submitted.description);
  await page.getByLabel('Community summary (optional)', { exact: true }).fill(submitted.communitySummary);
  await page.getByRole('button', { name: 'Submit complaint' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const card = page.getByRole('link', { name: /A study lamp needs repair/ });
  await expect(card).toContainText('Your complaint');
  await expect(card).not.toContainText('Room A-012');
  await card.click();
  await expect(page.getByRole('heading', { name: submitted.title })).toBeVisible();
});
