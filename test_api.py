import requests

# 1. Login
login_res = requests.post("http://127.0.0.1:8000/api/v1/auth/login", data={"username": "test@test.com", "password": "password"})
if login_res.status_code != 200:
    print("Login failed, attempting register...")
    reg_res = requests.post("http://127.0.0.1:8000/api/v1/auth/register", json={"email": "test@test.com", "password": "password", "username": "testuser"})
    login_res = requests.post("http://127.0.0.1:8000/api/v1/auth/login", data={"username": "test@test.com", "password": "password"})

token = login_res.json()["access_token"]
headers = {"Authorization": f"Bearer {token}"}

# 2. Create Game
game_res = requests.post("http://127.0.0.1:8000/api/v1/games", headers=headers)
game_id = game_res.json()["id"]
print(f"Created game: {game_id}")

# 3. Make Move e2e4
move_res = requests.post(f"http://127.0.0.1:8000/api/v1/games/{game_id}/move", headers=headers, json={"uci_move": "e2e4"})
print("Move status:", move_res.status_code)
print("Move response:", move_res.json())

