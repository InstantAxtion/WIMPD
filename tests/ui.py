"""Offline UI regression checks using the same assets that are packaged in the APK."""
from pathlib import Path
from shutil import which
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "app/src/main/assets"
ORIGIN = "https://appassets.androidplatform.net/"


def swipe(page, selector, dx=-170, dy=0, cancel=False):
    """Dispatch real Chromium touch events so scroll and tap handling run together."""
    region = page.locator(selector).first
    region.scroll_into_view_if_needed()
    rect = region.bounding_box()
    x = rect["x"] + rect["width"] / 2 - dx / 2
    y = rect["y"] + rect["height"] / 2 - dy / 2
    session = page.context.new_cdp_session(page)
    for step in range(9):
        session.send("Input.dispatchTouchEvent", {
            "type": "touchMove" if step else "touchStart",
            "touchPoints": [{"x": x + dx * step / 8, "y": y + dy * step / 8}]})
    session.send("Input.dispatchTouchEvent", {
        "type": "touchCancel" if cancel else "touchEnd", "touchPoints": []})
    session.detach()
    page.locator(".neighbor").wait_for(state="detached")


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(error))
    page.route(ORIGIN + "**", lambda route: route.fulfill(
        path=ASSETS / route.request.url.split("/")[-1]))
    page.clock.set_fixed_time("2026-01-12T12:00:00Z")
    page.goto(ORIGIN + "index.html")
    page.set_default_timeout(4000)

    def click(action):
        page.locator(f'[data-action="{action}"]').first.click()

    def save():
        page.locator("footer .primary").click()

    def selected_reminders():
        return page.locator('.chips [aria-pressed="true"]').all_inner_texts()

    full_name = "When Is My Next Payment Due?"
    assert page.locator("header").get_by_text(full_name, exact=True).is_visible()
    assert page.get_by_text("No payments yet").is_visible()
    for i, (name, amount, day, icon) in enumerate([
            ("Mortgage", "1800", 1, "home"), ("Tuition", "239.95", 14, "school"),
            ("Car loan", "350", 22, "car"), ("Phone bill", "68.00", 31, "phone")]):
        click("add")
        autopay = page.get_by_role("switch", name="On autopay?")
        assert autopay.get_attribute("aria-checked") == "false"
        page.fill("#name", name)
        page.fill("#amount", amount)
        click("pickIcon")
        click("icon:" + icon)
        if i == 1:
            assert page.locator(".colors button").count() == 16
            swipe(page, ".colors")
            page.wait_for_function("()=>document.querySelector('.colors').scrollLeft>50")
            assert page.locator("#color-name").inner_text() == "Blue"
            for color in ("Indigo", "Cyan", "Emerald", "Lime", "Lemon", "Copper", "Raspberry", "Silver"):
                page.get_by_role("button", name=color, exact=True).click()
                assert page.locator("#color-name").inner_text() == color
                assert page.locator('.colors [aria-pressed=true]').get_attribute("aria-label") == color
        else:
            click("color:" + str(i))
        click("pickDay")
        click("day:" + str(day))
        if i == 1:
            autopay.tap()
            assert page.get_by_role("switch", name="Reminders").get_attribute("aria-checked") == "false"
            click("switch")
            assert autopay.get_attribute("aria-checked") == "true"
            assert selected_reminders() == ["3 days before"]
            click("lead:7")
            click("lead:0")
            click("lead:3")
            assert selected_reminders() == ["7 days before", "On due date"]
            click("lead:3")
            click("custom")
            page.fill("#offset", "14")
            click("addLead")
        save()

    page.reload()
    assert page.locator(".item").count() == 4
    assert page.locator(".item").filter(has_text="Tuition").locator(".autopay").count() == 1
    assert page.get_by_text("$239.95").is_visible()
    def payment_color(name):
        return page.locator(".item").filter(has_text=name).locator(".symbol").evaluate(
            "e=>getComputedStyle(e).color")
    assert payment_color("Mortgage") == "rgb(182, 154, 255)"
    assert payment_color("Tuition") == "rgb(195, 207, 223)"
    assert page.get_by_text("In 2 days").is_visible()
    click("view")
    swipe(page, ".week", 170)
    assert page.locator("h1").inner_text() == "December 2025"
    swipe(page, ".hero")
    assert page.locator("h1").inner_text() == "January 2026"
    swipe(page, ".week", -20)
    swipe(page, ".week", -120, cancel=True)
    swipe(page, ".week", 12, -112)
    assert page.locator("main").evaluate("e=>e.scrollTop>0")
    assert page.locator("h1").inner_text() == "January 2026"
    assert page.locator(".week .selected").count() == 0
    page.locator('[data-action="select:14"]').tap()
    assert page.locator(".item").count() == 1
    page.emulate_media(reduced_motion="reduce")
    swipe(page, ".week")
    page.emulate_media(reduced_motion="no-preference")
    assert page.locator(".week .selected").count() == 0
    assert page.locator(".item").count() == 4
    assert page.get_by_text("Due Feb 28").is_visible()
    click("today")
    click("view")
    page.get_by_text("Tuition", exact=True).click()
    page.get_by_label("Mark paid", exact=True).click()
    click("paid")
    assert page.get_by_text("Tuition", exact=True).is_visible()
    assert page.locator(".hero .label").inner_text() == "Most recently paid first"
    assert page.locator(".item small").first.inner_text() == "Paid Jan 12, 2026"
    click("view")
    swipe(page, ".week")
    click("pending")
    assert page.get_by_text("Tuition", exact=True).is_visible()
    assert page.get_by_text("Due Feb 28").is_visible()
    click("today")
    click("reminders")
    assert page.locator(".item").count() == 4
    assert page.get_by_text("14 days before").is_visible()
    page.locator(".item").first.click()
    click("edit")
    assert autopay.get_attribute("aria-checked") == "true"
    autopay.tap()
    assert page.get_by_role("switch", name="Reminders").get_attribute("aria-checked") == "true"
    assert page.locator("#color-name").inner_text() == "Silver"
    assert page.locator(".colors").evaluate("""e=>{
      const rect=e.getBoundingClientRect(), selected=e.querySelector('[aria-pressed=true]').getBoundingClientRect()
      return rect.left <= selected.left+1 && selected.right <= rect.right+1
    }""")
    assert selected_reminders() == ["14 days before", "7 days before", "3 days before", "On due date"]
    page.fill("#name", 'Tuition <auto>')
    save()
    assert page.locator(".autopay").count() == 0
    page.get_by_text("Tuition <auto>", exact=True).click()
    click("remove")
    click("confirm")
    assert page.locator(".item").count() == 3
    for width in (320, 360, 412, 520):
        page.set_viewport_size({"width": width, "height": 680})
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
    # Records saved by version 1.0 have no frequency field.
    page.evaluate("payments.forEach(p=>delete p.frequency);persist(payments)")
    page.reload()
    assert page.locator(".item").count() == 3
    click("add")
    page.fill("#name", "Fortnight")
    page.fill("#amount", "29.05")
    page.select_option("#frequency", "biweekly")
    page.fill("#firstDate", "2026-01-01")
    click("switch")
    assert selected_reminders() == ["3 days before"]
    save()
    page.reload()
    bills = page.locator(".item").filter(has_text="Fortnight")
    assert bills.count() == 1 and "Jan 1" in bills.first.inner_text()
    click("view")
    assert bills.count() == 3
    assert [f"Jan {i}" in row.inner_text() for row, i in zip(bills.all(), (1,15,29))] == [True]*3
    bills.nth(1).click()
    page.get_by_label("Mark paid", exact=True).click()
    assert bills.count() == 2
    click("paid")
    assert bills.count() == 1 and "Paid Jan 12, 2026" in bills.first.inner_text()
    assert page.locator('[data-action="select:12"] i').count() == 1
    assert page.locator('[data-action="select:15"] i').count() == 0
    click("pending")
    swipe(page, ".week")
    assert bills.count() == 2 and "Feb 12" in bills.first.inner_text()
    click("today")
    click("reminders")
    assert bills.count() == 1
    assert "Jan 26" in bills.first.inner_text()  # 3 days before Jan 29, skipping Jan 15
    click("back")
    click("add")
    page.fill("#name", "W"*60)
    autopay.tap()
    page.fill("#amount", "999999999.99")
    page.select_option("#frequency", "yearly")
    page.fill("#firstDate", "2026-01-31")
    save()
    long_bill = page.locator(".item").filter(has_text="W"*60)
    assert long_bill.count() == 1
    swipe(page, ".week")
    assert long_bill.count() == 0
    page.evaluate("changeMonth('2027-01')")
    assert long_bill.count() == 1
    click("today")
    click("view")

    def fits():
        problems = page.evaluate("""() => {
          const targets = 'header, .full-name, .brand, main, .sheet, .row, .between, .columns, .week, .tabs, button, footer, .money, .price, h1, summary, .changes li'
          const issues = [...document.querySelectorAll(targets)].filter(e=>
            e.clientWidth && e.scrollWidth > e.clientWidth + 2).map(e=>e.className)
          const active = document.querySelector('#overlay:not([hidden])') || document.querySelector('main')
          for(const button of active.querySelectorAll('.primary, .secondary')) {
            if(button.clientHeight && button.scrollHeight > button.clientHeight + 2) issues.push(button.dataset.action)
          }
          const bottom = document.querySelector('footer')
          if(bottom && getComputedStyle(bottom).position==='fixed' &&
            bottom.getBoundingClientRect().top < document.querySelector('main').getBoundingClientRect().bottom-1) issues.push('footer')
          const controls = [...active.querySelectorAll('button:not(footer button), input, select, summary')].map(e=>e.getBoundingClientRect())
            .filter(r=>r.width && r.height)
          for (const [i,r] of controls.entries()) {
            for (const b of controls.slice(i+1)) {
              if (Math.min(r.right,b.right)>Math.max(r.left,b.left)+1 &&
                  Math.min(r.bottom,b.bottom)>Math.max(r.top,b.top)+1) issues.push('overlap '+i)
            }
          }
          return issues
        }""")
        assert not problems, problems

    for width,height,zoom in ((320,568,100),(360,640,150),(320,580,200),(640,330,130)):
        page.set_viewport_size({"width":width,"height":height})
        page.evaluate("scale=>{document.documentElement.style.fontSize=scale+'%'; adjustLayout();home(true)}", zoom)
        fits()
        assert page.locator("header .full-name").inner_text() == full_name
        assert page.evaluate("""() => {
          const title = document.querySelector('header .full-name').getBoundingClientRect()
          const icons = document.querySelector('header .row').getBoundingClientRect()
          return title.bottom <= document.querySelector('.hero').getBoundingClientRect().top &&
            (title.top >= icons.bottom || title.right <= icons.left)
        }""")
        page.evaluate("calendar=true;home(true)")
        fits()
        page.evaluate("changeMonth('2026-09')")
        fits()
        page.evaluate("calendar=false;home(true)")
        click("paid")
        fits()
        page.locator(".item").first.click()
        fits()
        click("editPaidDate")
        fits()
        page.keyboard.press("Escape")
        assert page.get_by_label("Mark unpaid").is_visible()
        click("close")
        click("pending")
        click("add")
        click("pickStart")
        fits()
        page.select_option("#startYear", "2028")
        click("startMonth:2028-02")
        click("pickDay")
        click("day:31")
        assert "First due Feb 29, 2028" in page.locator("#scheduleHint").inner_text()
        fits()
        click("back")
        page.evaluate("showDetails(payments[payments.length-1],month)")
        fits()
        click("payoff")
        assert "won’t cancel autopay" in page.locator(".sheet").inner_text()
        fits()
        page.keyboard.press("Escape")
        page.evaluate("editor(detail)")
        assert page.locator(".colors button").evaluate_all("""buttons=>buttons.every(b=>
          b.offsetWidth>=48 && b.offsetHeight>=48 && b.offsetTop===buttons[0].offsetTop)""")
        fits()
        page.evaluate("settings()")
        assert page.locator(".preferences").get_by_text(full_name, exact=True).is_visible()
        fits()
        heading = page.locator(".changes summary")
        assert heading.inner_text() == "What’s changed"
        entries = page.locator(".changes li")
        assert entries.first.is_hidden()
        heading.tap()
        assert entries.first.is_visible()
        fits()
        entries.last.scroll_into_view_if_needed()
        assert heading.evaluate("e=>e.getBoundingClientRect().top>=0")
        fits()
        heading.tap()
        assert entries.first.is_hidden()
    page.evaluate("close();document.documentElement.style.fontSize='100%';adjustLayout();home(true)")
    page.set_viewport_size({"width":360,"height":640})
    click("add")
    page.focus("#amount")
    page.set_viewport_size({"width":360,"height":268})
    page.wait_for_function("()=>document.querySelector('#amount').getBoundingClientRect().bottom<=innerHeight")
    fits()
    page.evaluate("home(true)")
    click("settings")
    assert page.get_by_label("Preview ding").is_visible()
    assert page.get_by_label("Check for updates").is_visible()
    page.locator(".changes summary").tap()
    manifest = ElementTree.parse(ASSETS.parent / "AndroidManifest.xml").getroot()
    installed = manifest.attrib["{http://schemas.android.com/apk/res/android}versionName"]
    labels = page.locator(".changes li small").all_inner_texts()
    assert labels[0] == f"v{installed} · Installed"
    assert page.locator(".changes [aria-current=true]").count() == 1
    versions = [tuple(map(int, label.split()[0][1:].split("."))) for label in labels]
    assert versions == sorted(set(versions), reverse=True)
    assert (1, 3, 4) in versions and versions[-1] == (1, 0, 0)
    page.keyboard.press("Escape")
    assert page.locator(".changes li").first.is_hidden()
    assert page.get_by_label("Check for updates").is_visible()
    page.keyboard.press("Escape")
    assert page.locator(".sheet").count() == 0
    assert not errors, errors
    print("Payment, calendar, reminder, update history and layout checks passed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        check(browser.new_page(viewport={"width": 390, "height": 810},
                               has_touch=True, is_mobile=True, timezone_id="UTC"))
        browser.close()
