import XCTest

/// Recorre la app en un iPhone simulado y guarda capturas.
final class DeltaFitUITests: XCTestCase {
    override func setUp() { continueAfterFailure = false }

    private func foto(_ nombre: String, _ app: XCUIApplication) {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = nombre
        a.lifetime = .keepAlways
        add(a)
    }

    /// La web de prueba manda el sticker igual que la página real (lib/android.ts → historiaIOS).
    func testStickerDeLaWebLlegaALaPantallaDeHistorias() {
        let app = XCUIApplication()
        app.launchEnvironment["PRUEBA_URL"] = ProcessInfo.processInfo.environment["PRUEBA_URL"] ?? "http://localhost:8099/"
        app.launch()
        let boton = app.webViews.buttons["COMPARTIR"]
        XCTAssertTrue(boton.waitForExistence(timeout: 90))
        foto("1-web", app)
        boton.tap()
        XCTAssertTrue(app.staticTexts["Tu historia"].waitForExistence(timeout: 15))
        XCTAssertTrue(app.buttons["Elegir de la galería"].exists)
        XCTAssertTrue(app.buttons["Seguir sin foto"].exists)
        foto("2-historia", app)
        app.buttons["Elegir de la galería"].tap()
        sleep(4)
        foto("3-galeria", app)
        app.terminate()
        app.launch()
        XCTAssertTrue(boton.waitForExistence(timeout: 90))
        boton.tap()
        XCTAssertTrue(app.buttons["Seguir sin foto"].waitForExistence(timeout: 15))
        app.buttons["Seguir sin foto"].tap() // el simulador no tiene Instagram: abre el menú para compartir
        sleep(4)
        foto("4-sin-instagram", app)
        XCTAssertFalse(app.staticTexts["No se pudo preparar la imagen. Intenta de nuevo."].exists)
    }

    func testAbreDeltaFit() {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 30))
        sleep(15)
        foto("0-inicio", app)
        XCTAssertFalse(app.staticTexts["No hay conexión.\nRevisa tu internet e intenta de nuevo."].exists)
    }
}
