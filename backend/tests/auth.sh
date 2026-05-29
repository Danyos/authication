#!/usr/bin/env bash
# End-to-end auth test. Requires the backend running on :3010.
# Usage:  bash tests/auth.sh

set -u
BASE="http://localhost:3010"
API="$BASE/api"
JAR="$(mktemp)"
EMAIL="test_$(date +%s%N)@example.com"
PASS="secret123"
NAME="Test Admin"

pass=0
fail=0
check() {
    local label="$1" expected="$2" actual="$3"
    if [ "$actual" = "$expected" ]; then
        echo "  PASS  $label  ($actual)"
        pass=$((pass+1))
    else
        echo "  FAIL  $label  (expected $expected, got $actual)"
        fail=$((fail+1))
    fi
}

echo "--- 1. Register ---"
body=$(curl -s -c "$JAR" -o /tmp/r.json -w "%{http_code}" \
    -X POST "$API/auth/register" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"$NAME\",\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")
check "POST /api/auth/register returns 201" 201 "$body"
grep -q "admin_token" "$JAR" && check "Set-Cookie admin_token" yes yes || check "Set-Cookie admin_token" yes no
grep -q "\"password\"" /tmp/r.json && check "Response excludes password" yes no || check "Response excludes password" yes yes

echo "--- 2. Login ---"
WRONG=$(mktemp)
code=$(curl -s -c "$WRONG" -o /dev/null -w "%{http_code}" \
    -X POST "$API/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"WRONG\"}")
check "Wrong password returns 401" 401 "$code"
grep -q "admin_token" "$WRONG" && check "Cookie NOT set on failed login" no yes || check "Cookie NOT set on failed login" no no

rm -f "$JAR" && JAR="$(mktemp)"
code=$(curl -s -c "$JAR" -o /dev/null -w "%{http_code}" \
    -X POST "$API/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")
check "Correct password returns 200" 200 "$code"
grep -q "admin_token" "$JAR" && check "Cookie set on successful login" yes yes || check "Cookie set on successful login" yes no

echo "--- 3. /api/auth/me ---"
code=$(curl -s -o /dev/null -w "%{http_code}" "$API/auth/me")
check "No cookie returns 401" 401 "$code"
code=$(curl -s -b "$JAR" -o /tmp/me.json -w "%{http_code}" "$API/auth/me")
check "Valid cookie returns 200" 200 "$code"
grep -q "$EMAIL" /tmp/me.json && check "/me returns logged-in user" yes yes || check "/me returns logged-in user" yes no

echo "--- 4. /admin ---"
code=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/admin")
check "No cookie returns 401" 401 "$code"
code=$(curl -s -b "$JAR" -o /tmp/adm.json -w "%{http_code}" "$BASE/admin")
check "Valid cookie returns 200" 200 "$code"
grep -q "Admin dashboard" /tmp/adm.json && check "/admin returns dashboard payload" yes yes || check "/admin returns dashboard payload" yes no

echo "--- 5. Logout ---"
code=$(curl -s -b "$JAR" -c "$JAR" -o /dev/null -w "%{http_code}" -X POST "$API/auth/logout")
check "Logout returns 200" 200 "$code"
# Cookie jar should have the cookie expired (empty value or past expiry)
if grep -q "admin_token" "$JAR" && ! grep "admin_token" "$JAR" | grep -Eq "[[:space:]][1-9][0-9]{9,}[[:space:]]+admin_token[[:space:]]+[^[:space:]]+$"; then
    check "Cookie cleared after logout" yes yes
else
    # Fall back: try /me with the same jar — it must 401
    code=$(curl -s -b "$JAR" -o /dev/null -w "%{http_code}" "$API/auth/me")
    [ "$code" = "401" ] && check "Cookie cleared after logout" yes yes || check "Cookie cleared after logout" yes no
fi
code=$(curl -s -b "$JAR" -o /dev/null -w "%{http_code}" "$API/auth/me")
check "/me after logout returns 401" 401 "$code"

echo
echo "RESULT: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
