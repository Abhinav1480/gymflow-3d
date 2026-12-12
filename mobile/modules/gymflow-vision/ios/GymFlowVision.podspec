Pod::Spec.new do |s|
  s.name = 'GymFlowVision'
  s.version = '1.0.0'
  s.summary = 'On-device GymFlow camera analysis.'
  s.author = 'GymFlow'
  s.license = 'Proprietary'
  s.homepage = 'https://developer.apple.com/documentation/vision'
  s.source = { :path => '.' }
  s.platform = :ios, '15.1'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Vision', 'ImageIO', 'HealthKit'
  s.source_files = '**/*.swift'
end
