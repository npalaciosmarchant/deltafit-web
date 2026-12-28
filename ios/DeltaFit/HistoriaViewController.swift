import UIKit
import PhotosUI

/// Recibe el sticker de la web y lo entrega a las historias de Instagram, sobre una foto.
/// Formato oficial: https://developers.facebook.com/docs/instagram-platform/sharing-to-stories
final class HistoriaViewController: UIViewController, UIImagePickerControllerDelegate, UINavigationControllerDelegate, PHPickerViewControllerDelegate {
    let sticker: Data
    private static let ladoMaximo: CGFloat = 1920

    init(sticker: Data) {
        self.sticker = sticker
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .pageSheet
        if let hoja = sheetPresentationController {
            hoja.detents = [.large()]
            hoja.prefersGrabberVisible = true
        }
    }

    required init?(coder: NSCoder) { fatalError("no se usa") }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = Colores.panel
        let imagen = UIImageView(image: UIImage(data: sticker))
        imagen.contentMode = .scaleAspectFit
        imagen.heightAnchor.constraint(equalToConstant: 240).isActive = true
        let titulo = etiqueta("Tu historia", .boldSystemFont(ofSize: 24), .white)
        let detalle = etiqueta("Elige la foto de fondo. En Instagram podrás mover el sticker.", .preferredFont(forTextStyle: .body), UIColor(white: 1, alpha: 0.75))
        let pila = UIStackView(arrangedSubviews: [imagen, titulo, detalle])
        pila.axis = .vertical
        pila.spacing = 10
        pila.setCustomSpacing(18, after: imagen)
        pila.setCustomSpacing(18, after: detalle)
        if UIImagePickerController.isSourceTypeAvailable(.camera) { pila.addArrangedSubview(boton("Sacar foto", principal: true, #selector(sacarFoto))) }
        pila.addArrangedSubview(boton("Elegir de la galería", principal: !UIImagePickerController.isSourceTypeAvailable(.camera), #selector(elegirFoto)))
        pila.addArrangedSubview(boton("Seguir sin foto", principal: false, #selector(sinFoto)))
        pila.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(pila)
        let m = view.layoutMarginsGuide
        NSLayoutConstraint.activate([
            pila.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 28),
            pila.leadingAnchor.constraint(equalTo: m.leadingAnchor, constant: 8),
            pila.trailingAnchor.constraint(equalTo: m.trailingAnchor, constant: -8),
        ])
    }

    private func etiqueta(_ t: String, _ f: UIFont, _ c: UIColor) -> UILabel {
        let l = UILabel()
        l.text = t
        l.font = f
        l.textColor = c
        l.numberOfLines = 0
        l.adjustsFontForContentSizeCategory = true
        return l
    }

    private func boton(_ t: String, principal: Bool, _ accion: Selector) -> UIButton {
        let b = UIButton(type: .system)
        b.setTitle(t, for: .normal)
        b.accessibilityIdentifier = t
        b.titleLabel?.font = .boldSystemFont(ofSize: 17)
        b.setTitleColor(principal ? Colores.carbon : .white, for: .normal)
        b.backgroundColor = principal ? Colores.lima : Colores.carbon
        b.layer.borderWidth = principal ? 0 : 1
        b.layer.borderColor = UIColor(white: 1, alpha: 0.35).cgColor
        b.heightAnchor.constraint(equalToConstant: 56).isActive = true
        b.addTarget(self, action: accion, for: .touchUpInside)
        return b
    }

    @objc private func sacarFoto() {
        let p = UIImagePickerController()
        p.sourceType = .camera
        p.delegate = self
        present(p, animated: true)
    }

    @objc private func elegirFoto() {
        var c = PHPickerConfiguration()
        c.filter = .images
        c.selectionLimit = 1
        let p = PHPickerViewController(configuration: c)
        p.delegate = self
        present(p, animated: true)
    }

    @objc private func sinFoto() { compartir(fondo: nil) }

    func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
        let foto = info[.originalImage] as? UIImage
        picker.dismiss(animated: true) { if let f = foto { self.compartir(fondo: f) } }
    }

    func imagePickerControllerDidCancel(_ picker: UIImagePickerController) { picker.dismiss(animated: true) }

    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        guard let p = results.first?.itemProvider, p.canLoadObject(ofClass: UIImage.self) else { return }
        p.loadObject(ofClass: UIImage.self) { obj, _ in
            DispatchQueue.main.async {
                if let f = obj as? UIImage { self.compartir(fondo: f) } else { self.avisar("No se pudo abrir esa foto.") }
            }
        }
    }

    /// Dibuja la foto derecha (según cómo se sacó) y en un tamaño que Instagram acepta bien.
    static func preparar(_ foto: UIImage) -> Data? {
        let lado = max(foto.size.width, foto.size.height)
        let escala = min(1, ladoMaximo / max(lado, 1))
        let tam = CGSize(width: round(foto.size.width * escala), height: round(foto.size.height * escala))
        let formato = UIGraphicsImageRendererFormat()
        formato.scale = 1
        formato.opaque = true
        return UIGraphicsImageRenderer(size: tam, format: formato).jpegData(withCompressionQuality: 0.9) { _ in foto.draw(in: CGRect(origin: .zero, size: tam)) }
    }

    func compartir(fondo: UIImage?) {
        let appId = Bundle.main.object(forInfoDictionaryKey: "FacebookAppID") as? String ?? ""
        if !appId.isEmpty, let url = URL(string: "instagram-stories://share?source_application=\(appId)"), UIApplication.shared.canOpenURL(url) {
            var item: [String: Any] = ["com.instagram.sharedSticker.stickerImage": sticker]
            if let f = fondo, let datos = Self.preparar(f) {
                item["com.instagram.sharedSticker.backgroundImage"] = datos
            } else {
                item["com.instagram.sharedSticker.backgroundTopColor"] = "#111111"
                item["com.instagram.sharedSticker.backgroundBottomColor"] = "#252525"
            }
            UIPasteboard.general.setItems([item], options: [.expirationDate: Date().addingTimeInterval(60 * 5)])
            UIApplication.shared.open(url)
            dismiss(animated: true)
            return
        }
        // Sin Instagram: menú normal para compartir o guardar el sticker.
        guard let img = UIImage(data: sticker) else { return }
        let menu = UIActivityViewController(activityItems: [img], applicationActivities: nil)
        menu.popoverPresentationController?.sourceView = view
        menu.completionWithItemsHandler = { [weak self] _, hecho, _, _ in if hecho { self?.dismiss(animated: true) } }
        present(menu, animated: true)
    }

    private func avisar(_ t: String) {
        let a = UIAlertController(title: nil, message: t, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Aceptar", style: .default))
        present(a, animated: true)
    }
}
