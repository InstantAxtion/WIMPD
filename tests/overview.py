"""All-date list and notification UI tests with a local Android bridge stand-in."""
from shutil import which
from playwright.sync_api import sync_playwright
from ui import ASSETS, ORIGIN, swipe


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(error))
    page.set_default_timeout(4000)
    page.route(ORIGIN + "**", lambda route: route.fulfill(
        path=ASSETS / route.request.url.split("/")[-1]))
    page.clock.set_fixed_time("2026-12-30T12:00:00Z")
    page.add_init_script("""window.Wimpd={
        read:()=>localStorage.bills||'[]', save:s=>{localStorage.bills=s;return true},
        available:()=>'', allowed:()=>true, version:()=>'test',
        exportPdf:()=>{localStorage.copy=localStorage.bills;backupResult('saved')},
        openPdf:()=>{window.pending=localStorage.copy;backupResult('preview',Date.now(),5,2,5,0)},
        discardBackup:()=>{window.pending=null},
        restoreBackup:()=>{localStorage.bills=window.pending;return true},
        alerts:()=>localStorage.inbox||'[]',
        readAlerts:()=>{localStorage.inbox=JSON.stringify(
            JSON.parse(localStorage.inbox).map(e=>({...e,unread:false})))}
    }""")
    page.goto(ORIGIN + "index.html")
    page.evaluate("""() => {
        const bill=(name,start,day,icon,color,frequency,paid=[])=>({
            ...createDraft(),id:icon,cents:6500,name,start,day,icon,color,frequency,paid,enabled:true,alerts:[7,3,0]})
        persist([
            bill('Insurance','2026-09',10,'shield',colors[3],'yearly',['2026-09']),
            bill('Rent','2027-01',1,'home',colors[0],'monthly'),
            bill('Phone bill','2026-12',30,'phone',colors[1],'monthly'),
            bill('Car loan','2026-12',17,'car',colors[5],'biweekly',['2026-12-17']),
            bill('Internet','2026-11',29,'wifi',colors[6],'monthly')
        ])
    }""")
    page.reload()

    def click(action):
        page.locator(f'[data-action="{action}"]').click()

    def names():
        return page.locator(".item .name").all_text_contents()

    expected = ["Internet", "Phone bill", "Car loan", "Rent", "Insurance"]
    assert names() == expected
    assert page.get_by_text("Due Jan 1, 2027").is_visible()
    assert page.get_by_text("Due Sep 10, 2027").is_visible()
    assert page.locator(".unread").count() == 0
    click("view")
    swipe(page, ".week")
    assert "Insurance" not in names()
    click("view")
    assert names() == expected
    page.get_by_text("Phone bill", exact=True).click()
    page.get_by_label("Mark paid", exact=True).click()
    assert names() == ["Internet", "Car loan", "Rent", "Phone bill", "Insurance"]
    assert page.get_by_text("Due Jan 30, 2027").is_visible()
    click("paid")
    assert names() == ["Phone bill", "Car loan", "Insurance"]
    assert page.locator(".item .grow small").all_inner_texts() == [
        "Paid Dec 30, 2026", "Date not recorded", "Date not recorded"]
    assert not page.get_by_role("button", name="Due", exact=False).count()
    # Fill in a legacy payment without changing the installment or its paid status.
    page.get_by_text("Insurance", exact=True).click()
    click("editPaidDate")
    assert page.locator("#paidDate").input_value() == ""
    page.fill("#paidDate", "2027-01-02")
    click("savePaidDate")
    assert page.locator("#paidDate").is_visible()
    page.fill("#paidDate", "2026-11-05")
    click("savePaidDate")
    assert names() == ["Phone bill", "Insurance", "Car loan"]
    page.get_by_text("Phone bill", exact=True).click()
    page.get_by_label("Mark unpaid").click()
    assert page.evaluate("!payments.find(p=>p.id==='phone').paidAt['2026-12']")
    click("pending")
    assert names() == expected
    click("settings")
    click("exportPdf")
    assert "PDF saved" in page.locator("#backup-feedback").inner_text()
    click("openPdf")
    assert page.locator(".restore-warning").is_visible()
    page.get_by_role("button", name="Cancel").click()
    assert names() == expected and page.evaluate("window.pending===null")
    page.evaluate("persist([])")
    page.reload()
    click("settings")
    assert page.get_by_label("Export backup PDF").is_disabled()
    page.evaluate("backupResult('readError')")
    assert "Nothing was changed" in page.locator("#backup-feedback").inner_text()
    click("openPdf")
    assert not page.locator(".restore-warning").count()
    assert page.evaluate("payments.length") == 0
    click("applyBackup")
    assert names() == expected
    click("paid")
    assert names() == ["Insurance", "Car loan"]
    assert page.get_by_text("Paid Nov 5, 2026").is_visible()
    click("pending")
    page.evaluate("""() => {
        localStorage.inbox=JSON.stringify([{id:'phone',key:'2026-12',posted:Date.now(),unread:true}])
        onInboxChanged()
    }""")
    assert page.locator(".unread").count() == 1
    assert page.locator(".unread").evaluate(
        "e=>getComputedStyle(e,'::after').backgroundColor") == "rgb(255, 80, 92)"
    click("reminders")
    assert names() == ["Phone bill"]
    click("upcoming")
    assert len(names()) == 15
    click("back")
    page.reload()
    assert page.locator(".unread").count() == 0
    click("reminders")
    assert names() == ["Phone bill"]
    click("back")

    # Start three months from December, then move the same bill five months out.
    click("add")
    page.fill("#name", "Deferred loan")
    page.fill("#amount", "125")
    click("pickStart")
    assert page.locator("#startYear").input_value() == "2026"
    assert page.locator(".month-picker button").count() == 12
    page.select_option("#startYear", "2027")
    page.get_by_role("button", name="March 2027").tap()
    click("pickDay")
    click("day:1")
    assert "First due Mar 1, 2027" in page.locator("#scheduleHint").inner_text()
    click("switch")
    page.locator("footer .primary").click()
    page.reload()
    loan = page.locator(".item").filter(has_text="Deferred loan")
    assert "Due Mar 1, 2027" in loan.inner_text()
    loan.click()
    click("edit")
    click("pickStart")
    assert page.locator(".month-picker .chosen").get_attribute("aria-label") == "March 2027"
    page.select_option("#startYear", "2028")
    click("close")
    assert page.locator("#start").inner_text() == "Mar 2027"
    click("pickStart")
    page.get_by_role("button", name="May 2027").tap()
    page.locator("footer .primary").click()
    page.reload()
    assert "Due May 1, 2027" in loan.inner_text()
    click("view")
    page.evaluate("changeMonth('2027-04')")
    assert loan.count() == 0
    swipe(page, ".week")
    assert "Due May 1, 2027" in loan.inner_text()
    click("reminders")
    click("upcoming")
    assert "Apr 28, 2027" in loan.inner_text()
    click("back")

    # Pay a future bill early, then an overdue bill later the same day.
    page.evaluate("calendar=false;home(true)")
    page.get_by_text("Rent", exact=True).click()
    page.get_by_label("Mark paid", exact=True).click()
    page.clock.set_fixed_time("2026-12-30T19:00:00Z")
    page.get_by_text("Internet", exact=True).click()
    page.get_by_label("Mark paid", exact=True).click()
    page.reload()
    click("paid")
    assert names() == ["Internet", "Rent", "Insurance", "Car loan"]
    assert page.get_by_text("Paid Dec 30, 2026").count() == 2
    click("view")
    click("select:30")
    assert names() == ["Internet", "Rent"]
    page.get_by_text("Internet", exact=True).click()
    assert "Due date" not in page.locator(".details").inner_text()
    click("editPaidDate")
    assert page.locator("#paidDate").input_value() == "2026-12-30"
    page.fill("#paidDate", "2026-11-03")
    click("savePaidDate")
    assert page.locator("h1").inner_text() == "November 2026"
    assert names() == ["Insurance", "Internet"]
    click("view")
    assert names() == ["Rent", "Insurance", "Internet", "Car loan"]
    page.get_by_text("Rent", exact=True).click()
    click("edit")
    page.select_option("#frequency", "biweekly")
    page.locator("footer .primary").click()
    page.reload()
    click("paid")
    assert "Paid Dec 30, 2026" in page.locator(".item").filter(has_text="Rent").inner_text()
    assert page.evaluate("payments.find(p=>p.id==='home').paidAt['2027-01-01'].date") == "2026-12-30"

    # Pay off a bill from an existing paid installment without adding a second payment.
    before = page.evaluate("payments.find(p=>p.id==='home')")
    page.get_by_text("Rent", exact=True).click()
    click("payoff")
    click("applyPayoff")
    assert names().count("Rent") == 1
    click("pending")
    assert "Rent" not in names()
    click("paid")
    page.get_by_text("Rent", exact=True).click()
    click("payoff")
    click("applyPayoff")
    assert page.evaluate("payments.find(p=>p.id==='home')") == before

    # Older bills default to manual payment. Closing an unpaid one records a
    # final installment and removes the schedule, including after a restore.
    page.evaluate("delete payments.find(p=>p.id==='car').autopay;persist(payments)")
    page.reload()
    page.get_by_text("Car loan", exact=True).click()
    click("edit")
    assert page.get_by_role("switch", name="On autopay?").get_attribute("aria-checked") == "false"
    click("autopay")
    page.locator("footer .primary").click()
    car = page.locator(".item").filter(has_text="Car loan")
    assert "Autopay" in car.inner_text()
    car.click()
    click("payoff")
    page.get_by_label("Cancel").click()
    assert page.get_by_label("Mark paid", exact=True).is_visible()
    click("payoff")
    click("applyPayoff")
    assert car.count() == 2
    final = car.filter(has_text="Paid off")
    assert "Paid Dec 30, 2026" in final.inner_text()
    click("settings")
    click("exportPdf")
    page.evaluate("persist([])")
    page.reload()
    click("settings")
    click("openPdf")
    click("applyBackup")
    assert car.count() == 0
    click("view")
    swipe(page, ".week")
    assert car.count() == 0
    click("view")
    click("reminders")
    click("upcoming")
    assert car.count() == 0
    click("back")
    click("paid")
    final.click()
    page.get_by_label("Reopen payment", exact=True).click()
    click("applyPayoff")
    assert "Autopay" in car.inner_text() and "Due Dec 31" in car.inner_text()
    assert page.evaluate("payments.find(p=>p.id==='car').paid") == ["2026-12-17"]
    click("reminders")
    click("upcoming")
    assert car.count() == 3
    assert not errors, errors
    print("Ordering, calendar, paid history, backups, unread badge, future starts, autopay and payoff passed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        check(browser.new_page(viewport={"width": 390, "height": 810},
                               has_touch=True, is_mobile=True, timezone_id="UTC"))
        browser.close()
