"""Offline UI regression checks using the same assets that are packaged in the APK."""
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "app/src/main/assets"
ORIGIN = "https://appassets.androidplatform.net/"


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
        page.fill("#name", name)
        page.fill("#amount", amount)
        click("pickIcon")
        click("icon:" + icon)
        click("color:" + str(i))
        click("pickDay")
        click("day:" + str(day))
        if i == 1:
            click("switch")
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
    assert page.get_by_text("$239.95").is_visible()
    assert page.get_by_text("In 2 days").is_visible()
    click("view")
    click("select:14")
    assert page.locator(".item").count() == 1
    click("view")
    page.get_by_text("Tuition", exact=True).click()
    page.get_by_label("Mark paid").click()
    click("paid")
    assert page.get_by_text("Tuition", exact=True).is_visible()
    click("view")
    click("next")
    click("pending")
    assert page.get_by_text("Tuition", exact=True).is_visible()
    assert page.get_by_text("Due Feb 28").is_visible()
    click("today")
    click("reminders")
    assert page.locator(".item").count() == 4
    assert page.get_by_text("14 days before").is_visible()
    page.locator(".item").first.click()
    click("edit")
    assert selected_reminders() == ["14 days before", "7 days before", "3 days before", "On due date"]
    page.fill("#name", 'Tuition <auto>')
    save()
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
    page.get_by_label("Mark paid").click()
    assert bills.count() == 2
    click("paid")
    assert bills.count() == 1 and "Jan 15" in bills.first.inner_text()
    click("pending")
    click("next")
    assert bills.count() == 2 and "Feb 12" in bills.first.inner_text()
    click("today")
    click("reminders")
    assert bills.count() == 1
    assert "Jan 26" in bills.first.inner_text()  # 3 days before Jan 29, skipping Jan 15
    click("back")
    click("add")
    page.fill("#name", "W"*60)
    page.fill("#amount", "999999999.99")
    page.select_option("#frequency", "yearly")
    page.fill("#firstDate", "2026-01-31")
    save()
    long_bill = page.locator(".item").filter(has_text="W"*60)
    assert long_bill.count() == 1
    click("next")
    assert long_bill.count() == 0
    page.evaluate("changeMonth('2027-01')")
    assert long_bill.count() == 1
    click("today")
    click("view")

    def fits():
        problems = page.evaluate("""() => {
          const targets = 'header, .full-name, .brand, main, .sheet, .row, .between, .columns, .week, .tabs, button, footer, .money, .price, h1'
          const issues = [...document.querySelectorAll(targets)].filter(e=>
            e.clientWidth && e.scrollWidth > e.clientWidth + 2).map(e=>e.className)
          const active = document.querySelector('#overlay:not([hidden])') || document.querySelector('main')
          const bottom = document.querySelector('footer')
          if(bottom && getComputedStyle(bottom).position==='fixed' &&
            bottom.getBoundingClientRect().top < document.querySelector('main').getBoundingClientRect().bottom-1) issues.push('footer')
          const controls = [...active.querySelectorAll('button:not(footer button), input, select')].map(e=>e.getBoundingClientRect())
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
        page.evaluate("showDetails(payments[payments.length-1],month)")
        fits()
        page.evaluate("editor(detail)")
        fits()
        page.evaluate("settings()")
        assert page.locator(".preferences").get_by_text(full_name, exact=True).is_visible()
        fits()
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
    assert not errors, errors
    print("Payment, calendar, reminder and layout checks passed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        check(browser.new_page(viewport={"width": 390, "height": 810},
                               has_touch=True, is_mobile=True, timezone_id="UTC"))
        browser.close()
