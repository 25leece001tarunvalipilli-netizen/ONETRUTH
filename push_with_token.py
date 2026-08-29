"""
ONE TRUTH: Automated GitHub Push Script
Usage:
    python push_with_token.py <YOUR_GITHUB_TOKEN>
or
    python push_with_token.py
(It will prompt for your GitHub Personal Access Token securely)
"""
import sys, getpass, os
from dulwich import porcelain
from dulwich.repo import Repo

REPO_URL = "https://github.com/25leece001tarunvalipilli-netizen/ONETRUTH.git"

def main():
    if len(sys.argv) > 1:
        token = sys.argv[1].strip()
    else:
        token = os.environ.get("GITHUB_TOKEN", "").strip()
        if not token:
            print("=== PUSH TO GITHUB: ONE TRUTH ===")
            print(f"Target Repository: {REPO_URL}")
            print("Please enter your GitHub Personal Access Token (with repo scope):")
            token = input("GitHub Token: ").strip()

    if not token:
        print("Error: No GitHub token provided.")
        sys.exit(1)

    auth_url = f"https://oauth2:{token}@github.com/25leece001tarunvalipilli-netizen/ONETRUTH.git"
    
    print("\nStaging latest project files...")
    repo_path = "."
    repo = Repo(repo_path)
    
    # Ensure HEAD is pointing to main
    try:
        if b'refs/heads/main' in repo.refs:
            repo.refs.set_symbolic_ref(b'HEAD', b'refs/heads/main')
    except Exception:
        pass

    files_to_add = [
        'index.html',
        'hospital_operations_dashboard.html',
        'supplies_engine.js',
        'ml_inference_engine.js',
        'ml_model_artifacts.js',
        'ml_model_artifacts.json',
        'train_models.py',
        'reconciliation_engine.js',
        'data_seed.js',
        'README.md',
        '.gitignore',
        'requirements.txt',
        'push_with_token.py'
    ]
    existing_files = [f for f in files_to_add if os.path.exists(f)]
    porcelain.add(repo_path, paths=existing_files)

    try:
        commit_sha = porcelain.commit(
            repo_path,
            message=b"Deploy ONE TRUTH: Hospital Operations Control Tower with ML, Life-Support Telemetry & Reconciliation Engine",
            committer=b"Tarun Valipilli <25leece001tarunvalipilli-netizen@users.noreply.github.com>",
            author=b"Tarun Valipilli <25leece001tarunvalipilli-netizen@users.noreply.github.com>"
        )
        print(f"Committed changes: {commit_sha.decode('utf-8')[:8]}")
    except Exception as e:
        print("Commit note (working tree may be clean):", e)

    print(f"Pushing to https://github.com/25leece001tarunvalipilli-netizen/ONETRUTH (branch: main)...")
    try:
        porcelain.push(repo_path, auth_url, refspecs=[b'refs/heads/main:refs/heads/main'])
        print("\nSUCCESS! Project has been pushed to GitHub!")
        print("View repository at: https://github.com/25leece001tarunvalipilli-netizen/ONETRUTH")
    except Exception as e:
        print(f"\nPush failed: {e}")
        print("Please ensure your GitHub token has 'repo' (read/write) permissions.")

if __name__ == "__main__":
    main()
