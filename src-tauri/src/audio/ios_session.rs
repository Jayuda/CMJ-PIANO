//! iOS only: the audio session must allow recording before cpal can see the microphone.
//! Measurement mode turns off the voice processing (gain control, noise removal) that blurs pitch.

use objc2::runtime::{AnyClass, AnyObject, Bool};
use objc2::msg_send;
use objc2_foundation::NSString;
use std::ptr;

#[link(name = "AVFoundation", kind = "framework")]
extern "C" {}

/// AVAudioSessionCategoryOptionDefaultToSpeaker: lesson sounds play from the speaker, not the earpiece.
const DEFAULT_TO_SPEAKER: usize = 0x8;

pub fn activate() -> Result<(), String> {
    unsafe {
        let class = AnyClass::get(c"AVAudioSession").ok_or("AVAudioSession is not available")?;
        let session: *mut AnyObject = msg_send![class, sharedInstance];
        if session.is_null() {
            return Err("no audio session".into());
        }
        let category = NSString::from_str("AVAudioSessionCategoryPlayAndRecord");
        let mode = NSString::from_str("AVAudioSessionModeMeasurement");
        let none: *mut *mut AnyObject = ptr::null_mut();

        let ok: Bool = msg_send![session, setCategory: &*category, withOptions: DEFAULT_TO_SPEAKER, error: none];
        if !ok.as_bool() {
            return Err("could not set the audio session to record".into());
        }
        let _: Bool = msg_send![session, setMode: &*mode, error: none];
        let ok: Bool = msg_send![session, setActive: Bool::YES, error: none];
        if !ok.as_bool() {
            return Err("could not start the audio session".into());
        }
    }
    Ok(())
}
