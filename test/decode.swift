import CoreImage
import Foundation
let dir = CommandLine.arguments[1]
let expect = try JSONDecoder().decode([String].self, from: Data(contentsOf: URL(fileURLWithPath: dir + "/expect.json")))
let det = CIDetector(ofType: CIDetectorTypeQRCode, context: nil, options: [CIDetectorAccuracy: CIDetectorAccuracyHigh])!
var bad = 0
for (i, t) in expect.enumerated() {
    let d = [UInt8](try Data(contentsOf: URL(fileURLWithPath: "\(dir)/\(i).pgm")))
    let head = String(decoding: d.prefix(20), as: UTF8.self).split(whereSeparator: { $0 == "\n" || $0 == " " })
    let n = Int(head[1])!
    let img = CIImage(bitmapData: Data(d.suffix(n * n)), bytesPerRow: n, size: CGSize(width: n, height: n), format: .L8, colorSpace: CGColorSpaceCreateDeviceGray())
    let got = (det.features(in: img).first as? CIQRCodeFeature)?.messageString
    if got != t { bad += 1; print("不符 #\(i) 長度 \(t.utf8.count)：\(got ?? "讀不到")") }
}
print("解碼 \(expect.count) 張，不符 \(bad) 張")
exit(bad == 0 ? 0 : 1)
