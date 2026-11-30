import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
window.ScriptoriumNative = {
  isNative: Capacitor.isNativePlatform(),
  Filesystem,
  Share,
  Directory,
  Encoding
};
