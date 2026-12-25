import Foundation
import Vision
import CoreImage

let args = CommandLine.arguments
guard args.count == 3 else {
    fputs("Usage: alter-vision-mask <frames_dir> <masks_dir>\n", stderr)
    exit(2)
}

let framesDir = URL(fileURLWithPath: args[1], isDirectory: true)
let masksDir = URL(fileURLWithPath: args[2], isDirectory: true)
let fm = FileManager.default
try fm.createDirectory(at: masksDir, withIntermediateDirectories: true)

let items = try fm.contentsOfDirectory(at: framesDir, includingPropertiesForKeys: nil)
    .filter { ["jpg", "jpeg", "png"].contains($0.pathExtension.lowercased()) }
    .sorted { $0.lastPathComponent < $1.lastPathComponent }

guard let ciContext = CIContext(options: nil) as CIContext?,
      let graySpace = CGColorSpace(name: CGColorSpace.linearGray) else {
    fputs("Failed to initialize CoreImage context\n", stderr)
    exit(1)
}

let request = VNGeneratePersonSegmentationRequest()
request.qualityLevel = .accurate
request.outputPixelFormat = kCVPixelFormatType_OneComponent8
let sequenceHandler = VNSequenceRequestHandler()

for frameURL in items {
    autoreleasepool {
        guard let image = CIImage(contentsOf: frameURL) else {
            fputs("Unable to read frame: \(frameURL.lastPathComponent)\n", stderr)
            exit(1)
        }
        do {
            try sequenceHandler.perform([request], on: image)
            guard let obs = request.results?.first as? VNPixelBufferObservation else {
                fputs("No mask generated for: \(frameURL.lastPathComponent)\n", stderr)
                exit(1)
            }
            let matte = CIImage(cvPixelBuffer: obs.pixelBuffer)
            let imgSize = image.extent.size
            let maskSize = matte.extent.size
            let scaleX = imgSize.width / max(1, maskSize.width)
            let scaleY = imgSize.height / max(1, maskSize.height)
            let scaled = matte
                .transformed(by: CGAffineTransform(scaleX: scaleX, y: scaleY))
                .cropped(to: image.extent)
            let stem = frameURL.deletingPathExtension().lastPathComponent
            let outURL = masksDir.appendingPathComponent("\(stem).png")
            try ciContext.writePNGRepresentation(
                of: scaled,
                to: outURL,
                format: .L8,
                colorSpace: graySpace,
                options: [:]
            )
        } catch {
            fputs("Vision mask error on \(frameURL.lastPathComponent): \(error.localizedDescription)\n", stderr)
            exit(1)
        }
    }
}
