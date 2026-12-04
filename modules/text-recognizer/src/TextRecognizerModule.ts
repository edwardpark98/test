import { NativeModule, requireOptionalNativeModule } from 'expo';

export type RecognizedLine = {
  text: string;
  /** 0–1; Android always reports 1. */
  confidence: number;
  /** Line height as a fraction of the photo height: bigger text = bigger number. */
  height: number;
  /** Distance from the top, as a fraction of the photo height. */
  top: number;
  left: number;
};

declare class TextRecognizerModule extends NativeModule<Record<string, never>> {
  recognize(uri: string): Promise<RecognizedLine[]>;
}

/** Null in Expo Go and on the web, where this native module isn't built in. */
export default requireOptionalNativeModule<TextRecognizerModule>('TextRecognizer');
