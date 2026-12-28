"""End-to-end checks. Run python tests/browser.py after python release.py."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "dist" / "Duskline.html"
errors = []


def run(browser, folder, url):
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    page.set_default_timeout(10000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    get = page.locator
    click = page.click
    attr = page.get_attribute
    assert get("#name").inner_text() == "Ember Lake"
    assert get("#scenes button").count() == 10
    assert get("#switches input").count() == 6
    assert attr("#style button:first-child", "aria-pressed") == "true"
    # Compare actual rendered pixels. Catch controls that change state without changing the picture.
    differences = page.evaluate("""() => {
        const {Natural, scenes, preset, sizes} = window.Duskline;
        const failures = [];
        const canvas=document.createElement('canvas');
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        function paint(renderer,f) {
            canvas.width=renderer.w; canvas.height=renderer.h;
            renderer.draw(ctx,f);
            return new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer);
        }
        for (const [i,scene] of scenes.entries()) {
            const opt=preset(i);
            const original=paint(new Natural(opt,1),0);
            for (const [key,label] of scene.details) {
                const altered=paint(new Natural({...opt,[key]:!opt[key]},1),0);
                if(!altered.some((v,j)=>v!==original[j]))failures.push([scene.name,label]);
            }
            for (const ratio of Object.keys(sizes)) {
                const r=new Natural({...opt,ratio},1);
                const start=paint(r,0),end=paint(r,1),middle=paint(r,.24);
                if(!start.every(v=>(v>>>24)===255))failures.push([scene.name,ratio,"transparency"]);
                if(!start.every((v,j)=>v===end[j]))failures.push([scene.name,ratio,"loop"]);
                if(!start.some((v,j)=>v!==middle[j]))failures.push([scene.name,ratio,"static"]);
            }
        }
        return failures;
    }""")
    assert not differences, differences
    # Ensure older saved scenes open without the newer additions.
    click("#share")
    page.fill("#link", "v1-0-7631-0-44-48-0-1-1-1-0")
    click("#import")
    assert attr("#style button:last-child", "aria-pressed") == "true"
    assert get("#feature").is_checked() and not get("#canoe").is_checked()
    click("#reset")
    for index in range(1, 11):
        click(f"#scenes button:nth-child({index})")
        assert get("#switches label").count() == 6
        assert not page.evaluate("document.getElementById('switches').innerHTML.includes('undefined')")
    click("#scenes button:first-child")
    assert get("#canoe").is_checked()
    page.set_viewport_size({"width":390,"height":844})
    click("#browse")
    click("#gallery button:nth-child(8)")
    assert get("#name").inner_text() == "Orbit Rise"
    assert get("#planet").is_checked()
    click("#planet")
    click("#share")
    orbital = get("#link").input_value()
    click("#close")
    click("#scenes button:first-child")
    click("#share")
    page.fill("#link", orbital)
    click("#import")
    assert get("#name").inner_text() == "Orbit Rise"
    assert not get("#planet").is_checked()
    page.set_viewport_size({"width":1280,"height":800})
    click("#scenes button:first-child")
    assert attr("#play", "title").startswith("Play")
    click("#play")
    page.wait_for_timeout(300)
    assert int(get("#timeline").input_value()) > 0
    click("#play")
    click("#palettes button:nth-child(4)")
    assert get("#sunText").inner_text() == "Moon height"
    click("#weather button:nth-child(3)")
    click("#birds")
    click("#undo")
    assert get("#birds").is_checked()
    click("#redo")
    assert not get("#birds").is_checked()
    page.fill("#seed", "42")
    page.press("#seed", "Enter")
    click("#favorite")
    click("#shuffle")
    click("#saved")
    click(".saved-card button:first-child")
    assert get("#seed").input_value() == "42"
    assert attr("#favorite", "aria-pressed") == "true"
    click("#share")
    code = get("#link").input_value()
    assert "v2-0-42-3" in code
    click("#close")
    click("#scenes button:nth-child(3)")
    assert get("#name").inner_text() == "Azure Coast"
    click("#share")
    page.fill("#link", code)
    click("#import")
    assert get("#name").inner_text() == "Ember Lake"
    click("#reset")
    click("#expand")
    page.wait_for_function("document.fullscreenElement || document.querySelector('.expanded')")
    click("#expand")
    page.wait_for_function("!document.fullscreenElement && !document.querySelector('.expanded')")
    page.select_option("#ratio", "9:16")
    for width in [320, 390, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 840})
        assert page.evaluate("document.body.scrollWidth <= window.innerWidth")
        if width <= 390:
            r = get(".frame").bounding_box()
            assert r["height"] > r["width"]
    assert attr("#art", "width") == "648"
    assert attr("#art", "height") == "1152"
    click("#export")
    assert get("#size").input_value() == "5"
    with page.expect_download() as item:
        click("#download")
    png = folder / "phone.png"
    item.value.save_as(png)
    with Image.open(png) as im:
        assert im.size == (1080, 1920)
        im.verify()
    page.select_option("#ratio", "16:9")
    click("#export")
    click("#formats button:nth-child(2)")
    with page.expect_download(timeout=90000) as item:
        click("#download")
    gif = folder / "loop.gif"
    item.value.save_as(gif)
    with Image.open(gif) as im:
        assert im.size == (768, 432) and im.n_frames == 200 and im.info["loop"] == 0
        first = im.convert("RGB").tobytes()
        for i in range(200):
            im.seek(i)
            im.load()
            assert im.info["duration"] == 40
        assert first != im.convert("RGB").tobytes()
    click("#export")
    click("#formats button:nth-child(3)")
    with page.expect_download() as item:
        click("#download")
    html = folder / "live.html"
    item.value.save_as(html)
    click("#about")
    with page.expect_download() as item:
        click("#content a.accent")
    zip_name = folder / "src.zip"
    item.value.save_as(zip_name)
    with ZipFile(zip_name) as archive:
        assert archive.testzip() is None
        assert "Duskline/LICENSE" in archive.namelist()
        assert not any(".openai" in name for name in archive.namelist())
    page.goto(html.as_uri())
    assert attr("canvas", "width") == "1536", errors
    before = get("canvas").evaluate("c=>c.toDataURL()")
    page.keyboard.press("Space")
    page.wait_for_timeout(300)
    assert before != get("canvas").evaluate("c=>c.toDataURL()")
    assert not errors, errors
    page.close()
    print("PASS", url)


if __name__ == "__main__":
    with TemporaryDirectory() as temp, sync_playwright() as engine:
        browser = engine.chromium.launch(channel="chrome", headless=True)
        for url in sys.argv[1:] or [APP.as_uri()]:
            run(browser, Path(temp), url)
        browser.close()
