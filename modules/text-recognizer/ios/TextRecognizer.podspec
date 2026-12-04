Pod::Spec.new do |s|
  s.name           = 'TextRecognizer'
  s.version        = '1.0.0'
  s.summary        = 'On-device text recognition for License to Pill'
  s.description    = 'Reads the text in a photo with Apple Vision, entirely on the device.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true
  s.frameworks     = 'Vision'

  s.dependency 'ExpoModulesCore'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
