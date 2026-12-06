import ExpoModulesCore
import UIKit

/// Draws every touch the app receives as a soft circle that follows the finger, so a screen
/// recording shows where each tap, drag and scroll happened. It watches `UIWindow.sendEvent`,
/// which every touch passes through, including the ones a UI test synthesises, and it never
/// changes the event.
///
/// Off unless the app is launched with the `ShowTouches` argument, so the apps carry no code
/// for it: `xcrun simctl launch booted <bundle id> -ShowTouches YES`, or a Maestro
/// `launchApp` with `arguments: { ShowTouches: 'YES' }`, as the README flows do.
public class TouchOverlayAppDelegate: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let asked = ProcessInfo.processInfo.arguments.contains { $0 == "ShowTouches" || $0 == "-ShowTouches" }
    if asked || UserDefaults.standard.bool(forKey: "ShowTouches") { TouchOverlay.enable() }
    return true
  }
}

enum TouchOverlay {
  private static var enabled = false
  private static var circles: [ObjectIdentifier: UIView] = [:]
  private static let size: CGFloat = 44

  static func enable() {
    guard !enabled,
      let original = class_getInstanceMethod(UIWindow.self, #selector(UIWindow.sendEvent(_:))),
      let replacement = class_getInstanceMethod(
        UIWindow.self, #selector(UIWindow.touchOverlay_sendEvent(_:)))
    else { return }
    enabled = true
    method_exchangeImplementations(original, replacement)
  }

  static func show(_ event: UIEvent, in window: UIWindow) {
    guard event.type == .touches, let touches = event.allTouches else { return }
    for touch in touches where touch.window === window {
      let id = ObjectIdentifier(touch)
      let point = touch.location(in: window)
      switch touch.phase {
      case .began:
        let circle = makeCircle()
        circle.center = point
        window.addSubview(circle)
        circles[id] = circle
        circle.transform = CGAffineTransform(scaleX: 0.6, y: 0.6)
        UIView.animate(withDuration: 0.12) { circle.transform = .identity }
      case .moved, .stationary:
        circles[id]?.center = point
        if let circle = circles[id] { window.bringSubviewToFront(circle) }
      case .ended, .cancelled:
        guard let circle = circles.removeValue(forKey: id) else { continue }
        circle.center = point
        UIView.animate(
          withDuration: 0.3,
          animations: {
            circle.alpha = 0
            circle.transform = CGAffineTransform(scaleX: 1.3, y: 1.3)
          },
          completion: { _ in circle.removeFromSuperview() })
      default:
        break
      }
    }
  }

  private static func makeCircle() -> UIView {
    let circle = UIView(frame: CGRect(x: 0, y: 0, width: size, height: size))
    circle.isUserInteractionEnabled = false
    circle.layer.cornerRadius = size / 2
    circle.backgroundColor = UIColor(white: 0.5, alpha: 0.35)
    circle.layer.borderColor = UIColor(white: 1, alpha: 0.85).cgColor
    circle.layer.borderWidth = 2
    circle.layer.shadowColor = UIColor.black.cgColor
    circle.layer.shadowOpacity = 0.25
    circle.layer.shadowRadius = 4
    circle.layer.shadowOffset = .zero
    return circle
  }
}

extension UIWindow {
  /// Swapped with `sendEvent(_:)`: this call runs the original, then draws the touches.
  @objc func touchOverlay_sendEvent(_ event: UIEvent) {
    touchOverlay_sendEvent(event)
    TouchOverlay.show(event, in: self)
  }
}
