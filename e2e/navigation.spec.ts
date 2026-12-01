import { test, expect } from '@playwright/test';
import { createTestUser, deleteTestUser, cleanupAllTestUsers, loginWithUser, TestUser } from './helpers/auth';

test.describe('Navigation Flow', () => {
  let adminUser: TestUser | null = null;
  let regularUser: TestUser | null = null;

  test.beforeAll(() => {
    cleanupAllTestUsers();
  });

  test.afterEach(async () => {
    if (adminUser) {
      deleteTestUser(adminUser.id);
      adminUser = null;
    }
    if (regularUser) {
      deleteTestUser(regularUser.id);
      regularUser = null;
    }
  });

  test.afterAll(() => {
    cleanupAllTestUsers();
  });

  test('admin user sees Homework, Incidents, Exams, Schedule, and Settings tabs, plus Users section in Settings', async ({ page }) => {
    adminUser = createTestUser('admin');
    await loginWithUser(page, adminUser);

    const expectDesktopTitle = (pattern: RegExp) =>
      expect(page.getByTestId('mobile-header-title')).toContainText(pattern);

    await expect(page.getByTestId('desktop-page-header')).not.toBeVisible();
    await expect(page.getByTestId('header-menu-button')).not.toBeVisible();

    // Default tab should be Homework
    await expectDesktopTitle(/שיעורי בית|Homework/);

    // Incidents
    await page.getByTestId('sidebar-tab-incidents').click();
    await expectDesktopTitle(/אירועי משמעת|School Incidents/);

    // Exams
    await page.getByTestId('sidebar-tab-exams').click();
    await expectDesktopTitle(/מבחנים|Exams/);

    // Schedule
    await page.getByTestId('sidebar-tab-schedule').click();
    await expectDesktopTitle(/מערכת שעות|Weekly Schedule/);

    // Settings (no standalone Admin tab)
    await expect(page.getByTestId('sidebar-tab-admin')).not.toBeVisible();
    await page.getByTestId('sidebar-tab-settings').click();
    await expectDesktopTitle(/הגדרות|Settings/);
    await expect(page.getByTestId('settings-appearance-card')).toBeVisible();
    await expect(page.getByTestId('settings-webtop-card')).toBeVisible();
    await expect(page.getByTestId('settings-users-card')).toBeVisible();

    // Account shortcut in full-width top header
    await page.getByTestId('header-account-button').click();
    await expectDesktopTitle(/הגדרות חשבון|Account Settings/);
    await expect(page.getByTestId('account-profile-card')).toBeVisible();
    await expect(page.getByTestId('account-password-card')).toBeVisible();
    await expect(page.getByTestId('logout-button')).toBeVisible();
  });

  test('regular user sees Homework, Incidents, Exams, Schedule, and Settings tabs but not Users section', async ({ page }) => {
    regularUser = createTestUser('user');
    await loginWithUser(page, regularUser);

    const expectDesktopTitle = (pattern: RegExp) =>
      expect(page.getByTestId('mobile-header-title')).toContainText(pattern);

    await expect(page.getByTestId('sidebar-tab-homework')).toBeVisible();
    await expect(page.getByTestId('sidebar-tab-incidents')).toBeVisible();
    await expect(page.getByTestId('sidebar-tab-exams')).toBeVisible();
    await expect(page.getByTestId('sidebar-tab-schedule')).toBeVisible();
    await expect(page.getByTestId('sidebar-tab-settings')).toBeVisible();
    await expect(page.getByTestId('sidebar-tab-admin')).not.toBeVisible();

    await page.getByTestId('sidebar-tab-schedule').click();
    await expectDesktopTitle(/מערכת שעות|Weekly Schedule/);

    await page.getByTestId('sidebar-tab-settings').click();
    await expectDesktopTitle(/הגדרות|Settings/);
    await expect(page.getByTestId('settings-webtop-card')).toBeVisible();
    await expect(page.getByTestId('settings-users-card')).not.toBeVisible();
  });

  test('child user sees Homework, Incidents, Exams, Schedule, and Settings, can use Settings without Webtop config or Users section', async ({ page }) => {
    regularUser = createTestUser('user', 'child');
    await loginWithUser(page, regularUser);

    const expectDesktopTitle = (pattern: RegExp) =>
      expect(page.getByTestId('mobile-header-title')).toContainText(pattern);

    await expect(page.getByTestId('sidebar-tab-homework')).toBeVisible();
    await expect(page.getByTestId('sidebar-tab-settings')).toBeVisible();
    await expect(page.getByTestId('sidebar-tab-admin')).not.toBeVisible();

    await page.getByTestId('sidebar-tab-schedule').click();
    await expectDesktopTitle(/מערכת שעות|Weekly Schedule/);

    await page.getByTestId('sidebar-tab-settings').click();
    await expectDesktopTitle(/הגדרות|Settings/);

    // Appearance & Language starts collapsed; expand to access selectors
    await expect(page.getByTestId('settings-language-selector')).not.toBeVisible();
    await page.getByTestId('settings-appearance-header').click();
    await expect(page.getByTestId('settings-language-selector')).toBeVisible();
    await expect(page.getByTestId('settings-theme-selector')).toBeVisible();

    // Webtop configuration and Users sections must NOT be visible to child
    await expect(page.getByTestId('settings-webtop-card')).not.toBeVisible();
    await expect(page.getByTestId('settings-users-card')).not.toBeVisible();

    // Webtop Sync button remains available in top header
    await expect(page.getByTestId('header-sync-button')).toBeVisible();
  });

  test('mobile view hides bottom dock, shows header hamburger menu that slides full-height sidebar, has Add User inside Settings Users section and bottom Logout on Account', async ({ page }) => {
    adminUser = createTestUser('admin');
    await loginWithUser(page, adminUser);

    // Switch to mobile viewport (iPhone 13 dimensions)
    await page.setViewportSize({ width: 390, height: 844 });

    const mobileHeader = page.getByTestId('mobile-header');
    const mobileTitle = page.getByTestId('mobile-header-title');
    await expect(mobileHeader).toBeVisible();
    await expect(mobileTitle).toContainText(/שיעורי בית|Homework/);
    await expect(page.getByTestId('desktop-page-header')).not.toBeVisible();
    await expect(page.getByTestId('mobile-dock')).not.toBeVisible();

    const menuBtn = page.getByTestId('header-menu-button');
    await expect(menuBtn).toBeVisible();
    const menuBtnBox = await menuBtn.boundingBox();
    const accountBtnBox = await page.getByTestId('header-account-button').boundingBox();
    expect(menuBtnBox).not.toBeNull();
    expect(accountBtnBox).not.toBeNull();
    if (menuBtnBox && accountBtnBox) {
      expect(Math.round(menuBtnBox.width)).toBe(36);
      expect(Math.round(menuBtnBox.height)).toBe(36);
    }

    // Open slide-out sidebar and verify it opens below the header without dimming
    await menuBtn.click();
    const drawerSidebar = page.getByTestId('desktop-sidebar');
    const drawerPanel = page.getByTestId('mobile-sidebar-panel');
    await expect(drawerSidebar).toBeVisible();
    await expect(mobileHeader).toBeVisible();

    const headerBox = await mobileHeader.boundingBox();
    const panelBox = await drawerPanel.boundingBox();
    const sidebarBox = await drawerSidebar.boundingBox();
    const contentSliderBox = await page.getByTestId('web-mobile-content-slider').boundingBox();
    expect(headerBox).not.toBeNull();
    expect(panelBox).not.toBeNull();
    expect(sidebarBox).not.toBeNull();
    expect(contentSliderBox).not.toBeNull();
    if (headerBox && panelBox && sidebarBox && contentSliderBox) {
      expect(panelBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height);
      expect(sidebarBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height);
      expect(panelBox.y + panelBox.height).toBeGreaterThanOrEqual(844);
      // Header stays in place while content slides aside by SIDEBAR_WIDTH (256px)
      expect(Math.round(headerBox.x)).toBe(16);
    }
    await expect
      .poll(async () => {
        const box = await page.getByTestId('web-mobile-content-slider').boundingBox();
        return box ? Math.abs(Math.round(box.x)) : 0;
      })
      .toBe(256);
    const openScrollMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(openScrollMetrics.scrollWidth).toBeLessThanOrEqual(openScrollMetrics.innerWidth);

    const drawerStyles = await page.evaluate(() => {
      const backdrop = document.querySelector('[data-testid="mobile-sidebar-backdrop"]') as HTMLElement | null;
      const panel = document.querySelector('[data-testid="mobile-sidebar-panel"]') as HTMLElement | null;
      return {
        backdropBg: backdrop ? getComputedStyle(backdrop).backgroundColor : null,
        panelShadow: panel ? getComputedStyle(panel).boxShadow : null,
        panelBorderLeft: panel ? getComputedStyle(panel).borderLeftWidth : null,
        panelBorderRight: panel ? getComputedStyle(panel).borderRightWidth : null,
      };
    });
    expect(drawerStyles.backdropBg).toBe('rgba(0, 0, 0, 0)');
    expect(drawerStyles.panelShadow === 'none' || !drawerStyles.panelShadow).toBe(true);
    expect(drawerStyles.panelBorderLeft).toBe('0px');
    expect(drawerStyles.panelBorderRight).toBe('0px');

    // Header menu button remains visible and toggles the sidebar closed
    await menuBtn.click();
    await expect(drawerSidebar).not.toBeVisible();

    // Backdrop click also closes the drawer
    await menuBtn.click();
    await expect(drawerSidebar).toBeVisible();
    await page.getByTestId('mobile-sidebar-backdrop').click();
    await expect(drawerSidebar).not.toBeVisible();

    // Incidents tab via slide-out sidebar
    await menuBtn.click();
    await page.getByTestId('sidebar-tab-incidents').click();
    await expect(mobileTitle).toContainText(/אירועי משמעת|School Incidents/);
    await expect(drawerSidebar).not.toBeVisible();
    await expect(page.getByTestId('desktop-page-header')).not.toBeVisible();

    // Settings tab via slide-out sidebar -> expand Users section and open Add User modal
    await menuBtn.click();
    await page.getByTestId('sidebar-tab-settings').click();
    await expect(mobileTitle).toContainText(/הגדרות|Settings/);
    await expect(drawerSidebar).not.toBeVisible();
    await expect(page.getByTestId('desktop-page-header')).not.toBeVisible();

    await page.getByTestId('settings-users-header').click();
    const addUserBtn = page.getByTestId('add-user-btn');
    await expect(addUserBtn).toBeVisible();
    await addUserBtn.click();
    await expect(page.getByTestId('user-modal')).toBeVisible();
    await page.getByTestId('create-user-cancel').click();

    // Click user avatar in mobile header to go to Account page
    await page.getByTestId('header-account-button').click();
    await expect(mobileTitle).toContainText(/הגדרות חשבון|Account Settings/);
    await expect(page.getByTestId('desktop-page-header')).not.toBeVisible();

    // Logout button should be visible on Account screen
    await expect(page.getByTestId('logout-button')).toBeVisible();
  });

  test('mobile web enables document-level scrolling and syncs Safari theme-color and color-scheme on theme change', async ({ page }) => {
    adminUser = createTestUser('admin');
    await loginWithUser(page, adminUser);

    await page.setViewportSize({ width: 390, height: 844 });

    // Body must allow document scrolling on mobile web (not overflow: hidden)
    // and document width must not overflow the 390px viewport (prevents Safari auto-zoom)
    const layoutMetrics = await page.evaluate(() => ({
      overflowY: getComputedStyle(document.body).overflowY,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(layoutMetrics.overflowY).not.toBe('hidden');
    expect(layoutMetrics.scrollWidth).toBeLessThanOrEqual(layoutMetrics.innerWidth);

    // Wait for mobile header to render after viewport switch, then verify no focus outline on input
    await expect(page.getByTestId('header-menu-button')).toBeVisible();
    const mobileSearchInput = page.getByTestId('homework-search-input');
    await mobileSearchInput.focus();
    const mobileFocusOutline = await mobileSearchInput.evaluate((el) => ({
      outlineStyle: getComputedStyle(el).outlineStyle,
      outlineWidth: getComputedStyle(el).outlineWidth,
    }));
    expect(mobileFocusOutline.outlineStyle === 'none' || mobileFocusOutline.outlineWidth === '0px').toBe(true);

    // Common version footer is visible on web mobile too
    await expect(page.getByTestId('web-version-footer')).toBeVisible();
    await expect(page.getByTestId('app-version-text')).toHaveText(/^v\d+\.\d+\.\d+/);

    // Navigate to Settings and expand sections (long scrollable page)
    await page.getByTestId('header-menu-button').click();
    await page.getByTestId('sidebar-tab-settings').click();
    await expect(page.getByTestId('desktop-sidebar')).not.toBeVisible();
    await page.getByTestId('settings-appearance-header').click();
    await page.getByTestId('settings-webtop-header').click();
    await page.getByTestId('settings-users-header').click();
    await expect(page.getByTestId('settings-theme-selector')).toBeVisible();

    // Scroll the top-level document and verify window.scrollY advances
    await page.evaluate(() => window.scrollTo(0, 200));
    const scrolledY = await page.evaluate(() => window.scrollY);
    expect(scrolledY).toBeGreaterThan(0);

    // With the sidebar open on a long page, body remains scrollable;
    // sidebar scrolls with the header until the header slides out, then freezes at top: 0
    // while its panel background continues to the bottom of the page.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByTestId('header-menu-button').click();
    await expect(page.getByTestId('desktop-sidebar')).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.body).overflowY)).not.toBe('hidden');

    const headerEl = page.getByTestId('mobile-header');
    const sidebarEl = page.getByTestId('desktop-sidebar');
    const panelEl = page.getByTestId('mobile-sidebar-panel');

    const initialHeaderBox = await headerEl.boundingBox();
    const initialSidebarBox = await sidebarEl.boundingBox();
    expect(initialHeaderBox).not.toBeNull();
    expect(initialSidebarBox).not.toBeNull();
    if (initialHeaderBox && initialSidebarBox) {
      expect(initialSidebarBox.y).toBeGreaterThanOrEqual(
        initialHeaderBox.y + initialHeaderBox.height
      );
    }

    // Partial scroll while header is still visible: sidebar scrolls up with header
    await page.evaluate(() => window.scrollTo(0, 20));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const midHeaderBox = await headerEl.boundingBox();
    const midSidebarBox = await sidebarEl.boundingBox();
    expect(midHeaderBox).not.toBeNull();
    expect(midSidebarBox).not.toBeNull();
    if (midHeaderBox && midSidebarBox && initialSidebarBox) {
      expect(midSidebarBox.y).toBeLessThan(initialSidebarBox.y);
      expect(midSidebarBox.y).toBeGreaterThan(0);
      expect(midSidebarBox.y).toBeGreaterThanOrEqual(midHeaderBox.y + midHeaderBox.height - 1);
    }

    // Deep scroll past header: header slides out, sidebar freezes at y = 0, panel reaches bottom
    await page.evaluate(() => window.scrollTo(0, 260));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(200);
    const deepHeaderBox = await headerEl.boundingBox();
    const deepSidebarBox = await sidebarEl.boundingBox();
    const deepPanelBox = await panelEl.boundingBox();
    expect(deepHeaderBox).not.toBeNull();
    expect(deepSidebarBox).not.toBeNull();
    expect(deepPanelBox).not.toBeNull();
    if (deepHeaderBox && deepSidebarBox && deepPanelBox) {
      expect(deepHeaderBox.y + deepHeaderBox.height).toBeLessThanOrEqual(0);
      expect(Math.round(deepSidebarBox.y)).toBe(0);
      expect(deepPanelBox.y + deepPanelBox.height).toBeGreaterThanOrEqual(844);
    }

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('desktop-sidebar')).not.toBeVisible();

    // Verify theme-color, color-scheme, and body background sync for Dark & Light
    await page.getByTestId('settings-theme-selector').click();
    await page.getByText(/^(כהה|Dark)$/).click();

    await expect.poll(async () => {
      return page.evaluate(() => ({
        themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
        colorScheme: document.documentElement.style.colorScheme,
        bodyBg: document.body.style.backgroundColor,
      }));
    }).toEqual({
      themeColor: '#090d16',
      colorScheme: 'dark',
      bodyBg: 'rgb(9, 13, 22)',
    });

    await page.getByTestId('settings-theme-selector').click();
    await page.getByText(/^(בהיר|Light)$/).click();

    await expect.poll(async () => {
      return page.evaluate(() => ({
        themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
        colorScheme: document.documentElement.style.colorScheme,
        bodyBg: document.body.style.backgroundColor,
      }));
    }).toEqual({
      themeColor: '#f6f7fc',
      colorScheme: 'light',
      bodyBg: 'rgb(246, 247, 252)',
    });
  });

  test('desktop web renders full-width header above sticky borderless sidebar, scrolls document, and syncs theme', async ({ page }) => {
    adminUser = createTestUser('admin');
    await loginWithUser(page, adminUser);

    await page.setViewportSize({ width: 1280, height: 420 });

    const container = page.getByTestId('web-desktop-container');
    const header = page.getByTestId('mobile-header');
    const sidebar = page.getByTestId('desktop-sidebar');
    await expect(container).toBeVisible();
    await expect(header).toBeVisible();
    await expect(sidebar).toBeVisible();
    await expect(page.getByTestId('header-menu-button')).not.toBeVisible();
    await expect(page.getByTestId('sidebar-account-button')).not.toBeVisible();
    await expect(page.getByTestId('sidebar-sync-button')).not.toBeVisible();

    const containerBox = await container.boundingBox();
    const headerBox = await header.boundingBox();
    const sidebarBox = await sidebar.boundingBox();
    expect(containerBox).not.toBeNull();
    expect(headerBox).not.toBeNull();
    expect(sidebarBox).not.toBeNull();
    if (containerBox && headerBox && sidebarBox) {
      // Desktop shell is capped at 1040px (256 sidebar + 16 gap + 768 content) and centered in 1280px
      expect(Math.round(containerBox.width)).toBe(1040);
      expect(Math.round(containerBox.x)).toBe(120);
      // Header spans the full centered container (with 24px horizontal padding matching content) above sidebar + content
      expect(Math.round(headerBox.width)).toBe(1040 - 48);
      expect(sidebarBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height);
    }

    // Last item on header aligns vertically with the end of the content on desktop
    const syncBtnBox = await page.getByTestId('header-sync-button').boundingBox();
    const searchWrapBox = await page.getByTestId('homework-search-input').evaluate((el) => {
      const rect = el.parentElement?.getBoundingClientRect();
      return rect ? { x: rect.x, width: rect.width } : null;
    });
    expect(syncBtnBox).not.toBeNull();
    expect(searchWrapBox).not.toBeNull();
    if (syncBtnBox && searchWrapBox && containerBox && sidebarBox) {
      const isRtlLayout = sidebarBox.x > containerBox.x + 100;
      if (isRtlLayout) {
        expect(Math.abs(syncBtnBox.x - searchWrapBox.x)).toBeLessThanOrEqual(1);
      } else {
        expect(
          Math.abs(syncBtnBox.x + syncBtnBox.width - (searchWrapBox.x + searchWrapBox.width))
        ).toBeLessThanOrEqual(1);
      }
    }

    // Focusing an input on desktop web must not show a focus border/outline
    const desktopSearchInput = page.getByTestId('homework-search-input');
    await desktopSearchInput.focus();
    const desktopFocusOutline = await desktopSearchInput.evaluate((el) => ({
      outlineStyle: getComputedStyle(el).outlineStyle,
      outlineWidth: getComputedStyle(el).outlineWidth,
    }));
    expect(desktopFocusOutline.outlineStyle === 'none' || desktopFocusOutline.outlineWidth === '0px').toBe(true);

    // Sidebar has app background, no border, and card-colored active pill
    const sidebarStyles = await page.evaluate(() => {
      const sb = document.querySelector('[data-testid="desktop-sidebar"]') as HTMLElement | null;
      const activeTab = document.querySelector('[data-testid="sidebar-tab-homework"]') as HTMLElement | null;
      const hdr = document.querySelector('[data-testid="mobile-header"]') as HTMLElement | null;
      return {
        sidebarBg: sb ? getComputedStyle(sb).backgroundColor : null,
        bodyBg: getComputedStyle(document.body).backgroundColor,
        sidebarBorderLeft: sb ? getComputedStyle(sb).borderLeftWidth : null,
        sidebarBorderRight: sb ? getComputedStyle(sb).borderRightWidth : null,
        activePillBg: activeTab ? getComputedStyle(activeTab).backgroundColor : null,
        activePillBorderWidth: activeTab ? getComputedStyle(activeTab).borderTopWidth : null,
        activePillBorderColor: activeTab ? getComputedStyle(activeTab).borderTopColor : null,
        headerBorderBottom: hdr ? getComputedStyle(hdr).borderBottomWidth : null,
        overflowY: getComputedStyle(document.body).overflowY,
      };
    });
    expect(sidebarStyles.sidebarBg).toBe(sidebarStyles.bodyBg);
    expect(sidebarStyles.sidebarBorderLeft).toBe('0px');
    expect(sidebarStyles.sidebarBorderRight).toBe('0px');
    expect(sidebarStyles.activePillBg).toBe('rgb(255, 255, 255)');
    expect(sidebarStyles.activePillBorderWidth).toBe('1px');
    expect(sidebarStyles.activePillBorderColor).toBe('rgb(214, 221, 230)');

    // Common version footer is visible and centered on desktop
    await expect(page.getByTestId('web-version-footer')).toBeVisible();
    await expect(page.getByTestId('app-version-text')).toHaveText(/^v\d+\.\d+\.\d+/);
    expect(sidebarStyles.headerBorderBottom).toBe('0px');
    expect(sidebarStyles.overflowY).not.toBe('hidden');

    // Navigate to Settings, expand sections (long scrollable page), and scroll down
    await page.getByTestId('sidebar-tab-settings').click();
    await page.getByTestId('settings-appearance-header').click();
    await page.getByTestId('settings-webtop-header').click();
    await page.getByTestId('settings-users-header').click();
    await expect(page.getByTestId('settings-theme-selector')).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 260));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    // Header scrolls out with content while sticky sidebar freezes at top: 0
    const scrolledHeaderBox = await header.boundingBox();
    const scrolledSidebarBox = await sidebar.boundingBox();
    expect(scrolledHeaderBox).not.toBeNull();
    expect(scrolledSidebarBox).not.toBeNull();
    if (scrolledHeaderBox && scrolledSidebarBox) {
      expect(scrolledHeaderBox.y).toBeLessThan(0);
      expect(Math.round(scrolledSidebarBox.y)).toBe(0);
    }

    // Scroll back up and verify theme-color / color-scheme / body background sync on desktop
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByTestId('settings-theme-selector').click();
    await page.getByText(/^(כהה|Dark)$/).click();

    await expect.poll(async () => {
      return page.evaluate(() => ({
        themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
        colorScheme: document.documentElement.style.colorScheme,
        bodyBg: document.body.style.backgroundColor,
      }));
    }).toEqual({
      themeColor: '#090d16',
      colorScheme: 'dark',
      bodyBg: 'rgb(9, 13, 22)',
    });

    await page.getByTestId('settings-theme-selector').click();
    await page.getByText(/^(בהיר|Light)$/).click();

    await expect.poll(async () => {
      return page.evaluate(() => ({
        themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
        colorScheme: document.documentElement.style.colorScheme,
        bodyBg: document.body.style.backgroundColor,
      }));
    }).toEqual({
      themeColor: '#f6f7fc',
      colorScheme: 'light',
      bodyBg: 'rgb(246, 247, 252)',
    });
  });
});
