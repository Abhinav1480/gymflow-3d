import ExpoModulesCore
import HealthKit
import Vision
import ImageIO

public class GymFlowVisionModule: Module {
  private func handler(_ uri: String) throws -> VNImageRequestHandler {
    guard let url = URL(string: uri), url.isFileURL,
          let cache = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first,
          url.resolvingSymlinksInPath().path.hasPrefix(cache.resolvingSymlinksInPath().path + "/"),
          let source = CGImageSourceCreateWithURL(url as CFURL, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
      throw NSError(domain: "GymFlowVision", code: 1, userInfo: [NSLocalizedDescriptionKey: "Could not read the temporary camera frame."])
    }
    let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString:Any]
    let orientation = CGImagePropertyOrientation(rawValue: properties?[kCGImagePropertyOrientation] as? UInt32 ?? 1) ?? .up
    return VNImageRequestHandler(cgImage: image, orientation: orientation)
  }
  public func definition() -> ModuleDefinition {
    Name("GymFlowVision")
    AsyncFunction("exportWorkout") { (id: String, name: String, started: Double, ended: Double, duration: Double, _: String) async throws in
      guard HKHealthStore.isHealthDataAvailable(), ended > started else {
        throw NSError(domain: "GymFlowHealth", code: 1, userInfo: [NSLocalizedDescriptionKey:"Apple Health is unavailable for this workout."])
      }
      let store = HKHealthStore()
      let type = HKObjectType.workoutType()
      try await store.requestAuthorization(toShare: [type], read: [])
      guard store.authorizationStatus(for: type) == .sharingAuthorized else {
        throw NSError(domain: "GymFlowHealth", code: 2, userInfo: [NSLocalizedDescriptionKey:"Workout sharing permission was declined."])
      }
      let workout = HKWorkout(activityType: .other, start: Date(timeIntervalSince1970: started/1000), end: Date(timeIntervalSince1970: ended/1000),
        duration: max(0,min(duration,ended-started))/1000, totalEnergyBurned: nil, totalDistance: nil,
        metadata: [HKMetadataKeySyncIdentifier:"gymflow-"+id,HKMetadataKeySyncVersion:1,"GymFlowRoutine":name])
      try await store.save(workout)
    }
    AsyncFunction("labels") { (uri: String) throws -> [[String: Any]] in
      let request = VNClassifyImageRequest()
      try self.handler(uri).perform([request])
      return (request.results ?? []).filter { $0.confidence >= 0.25 }.prefix(12).map { ["name": $0.identifier, "confidence": $0.confidence] }
    }
    AsyncFunction("pose") { (uri: String) throws -> [[String: Any]] in
      let request = VNDetectHumanBodyPoseRequest()
      try self.handler(uri).perform([request])
      guard let observation = request.results?.first else { return [] }
      let points = try observation.recognizedPoints(.all)
      let joints: [VNHumanBodyPoseObservation.JointName:String] = [.leftShoulder:"leftShoulder",.rightShoulder:"rightShoulder",.leftElbow:"leftElbow",.rightElbow:"rightElbow",.leftWrist:"leftWrist",.rightWrist:"rightWrist",.leftHip:"leftHip",.rightHip:"rightHip",.leftKnee:"leftKnee",.rightKnee:"rightKnee",.leftAnkle:"leftAnkle",.rightAnkle:"rightAnkle"]
      return joints.compactMap { joint, name in
        guard let p = points[joint] else { return nil }
        return ["name":name,"x":p.location.x,"y":1-p.location.y,"confidence":p.confidence]
      }
    }
  }
}
