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

    assert page.get_by_text("No payments yet").is_visible()
    for i, (name, amount, day, icon) in enumerate([
            ("Mortgage", "1800", 1, "home"), ("SoFi", "239.95", 14, "school"),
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
    page.get_by_text("SoFi", exact=True).click()
    page.get_by_label("Mark paid").click()
    click("paid")
    assert page.get_by_text("SoFi", exact=True).is_visible()
    click("next")
    click("pending")
    assert page.get_by_text("SoFi", exact=True).is_visible()
    assert page.get_by_text("Due Feb 28").is_visible()
    click("today")
    click("reminders")
    assert page.locator(".item").count() == 4
    assert page.get_by_text("14 days before").is_visible()
    page.locator(".item").first.click()
    click("edit")
    page.fill("#name", 'SoFi <auto>')
    save()
    page.get_by_text("SoFi <auto>", exact=True).click()
    click("remove")
    click("confirm")
    assert page.locator(".item").count() == 3
    for width in (320, 360, 412, 520):
        page.set_viewport_size({"width": width, "height": 680})
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
    assert not errors, errors
    print("Payment, calendar, reminder and layout checks passed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        check(browser.new_page(viewport={"width": 390, "height": 810},
                               has_touch=True, is_mobile=True, timezone_id="UTC"))
        browser.close()
