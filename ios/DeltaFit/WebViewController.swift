import UIKit
import WebKit

/// Muestra www.deltafit.cl/app a pantalla completa. Lo propio del iPhone (historias, imprimir) llega por mensajes de la web.
final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var web: WKWebView!
    private let error = UIStackView()
    private var impresion: WKWebView?

    static var inicio: URL {
        #if DEBUG
        if let prueba = ProcessInfo.processInfo.environment["PRUEBA_URL"], let u = URL(string: prueba) { return u }
        #endif
        return URL(string: "https://www.deltafit.cl/app/?origen=ios")!
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func loadView() {
        let c = WKWebViewConfiguration()
        c.limitsNavigationsToAppBoundDomains = true // permite el modo sin conexión (service worker)
        c.allowsInlineMediaPlayback = true
        c.applicationNameForUserAgent = "DeltaFitiOS"
        for nombre in ["historia", "imprimir"] { c.userContentController.add(Intermediario(self), name: nombre) }
        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = Colores.carbon
        web.scrollView.backgroundColor = Colores.carbon
        web.scrollView.contentInsetAdjustmentBehavior = .never
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        let fondo = UIView()
        fondo.backgroundColor = Colores.carbon
        web.translatesAutoresizingMaskIntoConstraints = false
        fondo.addSubview(web)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: fondo.topAnchor), web.bottomAnchor.constraint(equalTo: fondo.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: fondo.leadingAnchor), web.trailingAnchor.constraint(equalTo: fondo.trailingAnchor),
        ])
        armarError(en: fondo)
        view = fondo
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        web.load(URLRequest(url: Self.inicio))
    }

    // MARK: Sin conexión la primera vez
    private func armarError(en v: UIView) {
        let texto = UILabel()
        texto.text = "No hay conexión.\nRevisa tu internet e intenta de nuevo."
        texto.numberOfLines = 0
        texto.textAlignment = .center
        texto.textColor = .white
        texto.font = .preferredFont(forTextStyle: .body)
        let boton = UIButton(type: .system)
        boton.setTitle("Reintentar", for: .normal)
        boton.setTitleColor(Colores.carbon, for: .normal)
        boton.titleLabel?.font = .boldSystemFont(ofSize: 17)
        boton.backgroundColor = Colores.lima
        boton.contentEdgeInsets = UIEdgeInsets(top: 14, left: 28, bottom: 14, right: 28)
        boton.addTarget(self, action: #selector(reintentar), for: .touchUpInside)
        error.axis = .vertical
        error.spacing = 20
        error.alignment = .center
        error.addArrangedSubview(texto)
        error.addArrangedSubview(boton)
        error.isHidden = true
        error.translatesAutoresizingMaskIntoConstraints = false
        v.addSubview(error)
        NSLayoutConstraint.activate([error.centerYAnchor.constraint(equalTo: v.centerYAnchor), error.leadingAnchor.constraint(equalTo: v.leadingAnchor, constant: 32), error.trailingAnchor.constraint(equalTo: v.trailingAnchor, constant: -32)])
    }

    @objc private func reintentar() {
        error.isHidden = true
        web.isHidden = false
        if web.url == nil { web.load(URLRequest(url: Self.inicio)) } else { web.reload() }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError e: Error) {
        guard (e as NSError).code != NSURLErrorCancelled else { return }
        web.isHidden = true
        error.isHidden = false
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    // MARK: Enlaces: lo de Delta Fit queda aquí; WhatsApp, Instagram, correo y mapas se abren en su app
    static func esPropio(_ u: URL) -> Bool {
        guard let host = u.host else { return u.scheme == "about" || u.scheme == "blob" || u.scheme == "data" }
        #if DEBUG
        if host == "localhost" { return true }
        #endif
        return host == "www.deltafit.cl" || host == "deltafit.cl"
    }

    func webView(_ webView: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url else { return decisionHandler(.cancel) }
        if a.targetFrame?.isMainFrame == false || Self.esPropio(u) { return decisionHandler(.allow) }
        UIApplication.shared.open(u)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { if Self.esPropio(u) { webView.load(a.request) } else { UIApplication.shared.open(u) } }
        return nil
    }

    // MARK: alert() y confirm() de la web
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in completionHandler() })
        mostrar(a, siNo: completionHandler)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in completionHandler(true) })
        mostrar(a) { completionHandler(false) }
    }

    private func mostrar(_ c: UIViewController, siNo: () -> Void) {
        guard presentedViewController == nil else { return siNo() }
        present(c, animated: true)
    }

    // MARK: Mensajes de la web
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let d = m.body as? [String: Any] else { return }
        switch m.name {
        case "historia":
            guard let s = d["img"] as? String, let datos = Data(base64Encoded: s), UIImage(data: datos) != nil else { return avisar("No se pudo preparar la imagen. Intenta de nuevo.") }
            if presentedViewController != nil { dismiss(animated: false) }
            present(HistoriaViewController(sticker: datos), animated: true)
        case "imprimir":
            guard let html = d["html"] as? String else { return }
            imprimir(titulo: d["titulo"] as? String ?? "Delta Fit", html: html)
        default: break
        }
    }

    /// Abre la impresión del iPhone, que también permite guardar en PDF o compartir.
    private func imprimir(titulo: String, html: String) {
        let w = WKWebView(frame: CGRect(x: 0, y: 0, width: 600, height: 800))
        w.navigationDelegate = self
        impresion = w
        w.accessibilityLabel = titulo
        w.loadHTMLString(html, baseURL: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard webView === impresion else { return }
        let p = UIPrintInteractionController.shared
        let info = UIPrintInfo(dictionary: nil)
        info.jobName = webView.accessibilityLabel ?? "Delta Fit"
        info.outputType = .general
        p.printInfo = info
        p.printFormatter = webView.viewPrintFormatter()
        p.present(animated: true) { [weak self] _, _, _ in self?.impresion = nil }
    }

    private func avisar(_ texto: String) {
        let a = UIAlertController(title: nil, message: texto, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Aceptar", style: .default))
        present(a, animated: true)
    }
}

/// Evita que la web y esta pantalla se retengan entre sí.
final class Intermediario: NSObject, WKScriptMessageHandler {
    weak var destino: WKScriptMessageHandler?
    init(_ d: WKScriptMessageHandler) { destino = d }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { destino?.userContentController(c, didReceive: m) }
}
