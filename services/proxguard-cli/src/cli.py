import os, sys, json, requests

ORCH = os.getenv("ORCH_URL", "http://localhost:8081/api/v1")

def main():
    cmd = " ".join(sys.argv[1:]) or "status"
    r = requests.post(f"{ORCH}/cli/execute", json={"command": cmd})
    r.raise_for_status()
    data = r.json()
    print(data.get("stdout",""))
    return data.get("exit_code", 0)

if __name__ == "__main__":
    raise SystemExit(main())
