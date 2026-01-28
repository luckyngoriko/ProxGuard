import json, hashlib, sys

def canonical_json(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")

manifest = {
    "kind": "dns_zone",
    "spec": {
        "domain": "apply.com",
        "records": [{"type": "TXT", "name": "@", "value": "v=spf1 -all", "ttl": 3600}]
    }
}
run_id = "run_a5b81dcb0ed7"
release_id = "dns_release_" + run_id

pkg = {
    "release_id": release_id,
    "run_id": run_id,
    "manifest": manifest,
    "manifest_hash": "sha256:" + hashlib.sha256(canonical_json(manifest)).hexdigest()
}

pkg_bytes = canonical_json(pkg)
pkg["package_hash"] = "sha256:" + hashlib.sha256(pkg_bytes).hexdigest()

print(json.dumps(pkg))
