use base64::{engine::general_purpose::STANDARD, Engine};
use minisign_verify::{PublicKey, Signature};
use serde_json::Value;
use std::fs;

// Run explicitly after packaging. Ordinary CI never needs the private key.
#[test]
#[ignore = "requires signed Windows distribution"]
fn verify_distribution() {
    let cfg: Value = serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
    let dist = std::path::Path::new("target/distribution");
    let manifest: Value =
        serde_json::from_slice(&fs::read(dist.join("latest.json")).unwrap()).unwrap();
    let version = env!("CARGO_PKG_VERSION");
    assert_eq!(manifest["version"], version);
    let platform = &manifest["platforms"]["windows-x86_64"];
    let name = format!("Mopai-{version}-Windows-x64-Setup.exe");
    assert_eq!(
        platform["url"],
        format!("https://github.com/Ele-Cat/mopai/releases/download/v{version}/{name}")
    );
    let sig = fs::read_to_string(dist.join(format!("{name}.sig"))).unwrap();
    assert_eq!(platform["signature"], sig.trim());
    let decode = |s: &str| String::from_utf8(STANDARD.decode(s.trim()).unwrap()).unwrap();
    let key = PublicKey::decode(&decode(
        cfg["plugins"]["updater"]["pubkey"].as_str().unwrap(),
    ))
    .unwrap();
    let signature = Signature::decode(&decode(&sig)).unwrap();
    key.verify(&fs::read(dist.join(name)).unwrap(), &signature, true)
        .unwrap();
    assert_eq!(
        signature
            .trusted_comment()
            .split('\t')
            .find_map(|s| s.strip_prefix("version:")),
        Some(version)
    );
}
