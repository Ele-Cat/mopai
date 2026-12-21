use base64::{engine::general_purpose::STANDARD, Engine};
use minisign_verify::{PublicKey, Signature};
use serde_json::Value;
use std::fs;

// CI uses a disposable key for manual builds. Never accept it for a tagged release.
#[test]
#[ignore = "requires a complete signed desktop distribution"]
fn verify_distribution() {
    let cfg: Value = serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
    let dist = std::path::Path::new("target/distribution");
    let manifest: Value =
        serde_json::from_slice(&fs::read(dist.join("latest.json")).unwrap()).unwrap();
    let version = env!("CARGO_PKG_VERSION");
    assert_eq!(manifest["version"], version);
    let platforms = manifest["platforms"].as_object().unwrap();
    let expected = [
        ("windows-x86_64", "Windows-x64-Setup.exe"),
        ("windows-aarch64", "Windows-arm64-Setup.exe"),
        ("darwin-x86_64", "macOS-x64.app.tar.gz"),
        ("darwin-aarch64", "macOS-arm64.app.tar.gz"),
        ("linux-x86_64-deb", "Linux-amd64.deb"),
        ("linux-aarch64-deb", "Linux-arm64.deb"),
        ("linux-x86_64-rpm", "Linux-x86_64.rpm"),
        ("linux-aarch64-rpm", "Linux-aarch64.rpm"),
    ];
    assert_eq!(platforms.len(), expected.len());
    let decode = |s: &str| String::from_utf8(STANDARD.decode(s.trim()).unwrap()).unwrap();
    let test_key = dist.join("TEST-ONLY.pub");
    let production = cfg["plugins"]["updater"]["pubkey"].as_str().unwrap();
    let pubkey = if std::env::var("GITHUB_EVENT_NAME").as_deref() == Ok("workflow_dispatch") {
        let key = fs::read_to_string(test_key).unwrap();
        assert_ne!(key.trim(), production);
        key
    } else {
        assert!(!test_key.exists());
        production.to_string()
    };
    let key = PublicKey::decode(&decode(&pubkey)).unwrap();
    for (target, suffix) in expected {
        let name = format!("Mopai-{version}-{suffix}");
        let platform = &platforms[target];
        assert_eq!(
            platform["url"],
            format!("https://github.com/Ele-Cat/mopai/releases/download/v{version}/{name}")
        );
        let sig = fs::read_to_string(dist.join(format!("{name}.sig"))).unwrap();
        assert_eq!(platform["signature"], sig.trim());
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
}
