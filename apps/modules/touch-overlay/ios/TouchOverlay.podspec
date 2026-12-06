Pod::Spec.new do |s|
  s.name           = 'TouchOverlay'
  s.version        = '1.0.0'
  s.summary        = 'Draws touches for showcase screen recordings'
  s.description    = 'Draws each touch as a circle that follows the finger, for showcase screen recordings.'
  s.license        = 'MIT'
  s.author         = 'WhileUI'
  s.homepage       = 'https://github.com/whileloophq/whileui'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end
