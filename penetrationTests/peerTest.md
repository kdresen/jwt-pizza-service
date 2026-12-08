# Peer Pentest Report

Isaac Smith, Kallai Dresen

# Self Attacks

## Isaac Smith Self Pentest

### Attack 1: Brute force login

- **Date:** 12/3/26
- **Target:** pizza-service.isaacws.online
- **Classification:** Identification and Authentication Failures (OWASP A07)
- **Severity:** 3
- **Description:** I sent the `PUT /api/auth` login request to Burp Suite Intruder and ran a list of guessed passwords against the seed admin account `a@jwt.com`. There's no rate limiting on the endpoint, so I could run a normal dictionary attack and guess the password pretty easily. The endpoint returned a 200 for the correct password and returned a 404, which probably should have been a 401 for the wrong password.
- **Corrections:** Add rate limiting so that an attacker can't have unlimited guesses at a password, and add force users to create more complex passwords.

![Intruder brute force result](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/bruteforce-intruder.png)

`admin` returns 200 and every other guess returns 404.

### Attack 2: SQL Injection

- **Date:** 12/6/26
- **Target:** pizza-service.isaacws.online
- **Classification:** Injection (OWASP A03)
- **Severity:** 2
- **Description:** The `GET /api/franchise` endpoint takes a `limit` query parameter that gets aded straight into the SQL. I sent `GET /api/franchise?page=0&limit=abc` through Burp Repeater and the server returned a 500 with the error `Undeclared variable: abc1`. My input in the query parameter reached the raw SQL query. This endpoint requires no authentication, so anyone can hit this endpoint. There's also a 500 error that is leaked with some of the source code, so that would give an attacker more information.
- **Corrections:** sanitize the input in the query parameter in the URL before building the query. The `limit` and `page` should be coerced so that the input can never actually land in a SQL string. Also, stop returning the error responses outside of local development.

![SQL injection via limit parameter](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/sqli-franchise.png)

Sending `limit=abc` returns a 500 with the actual SQL error.

### Attack 3: Sensitive information disclosure via /api/docs

- **Date:** 12/6/26
- **Target:** pizza-service.isaacws.online
- **Classification:** Security Misconfiguration (OWASP A05)
- **Severity:** 1
- **Description:** I hit `GET /api/docs` without logging in and got back a 200 with the entire API dumped out, every endpoint, method, and example request and response. At the bottom there's a `config` block that shows internal stuff like the database host and the pizza factory URL. None of that should be visible to someone who isn't even logged in, and it basically hands an attacker a map of the backend to start from.
- **Corrections:** Take the `config` block out of the `/api/docs` response entirely and take the docs out of production.

![Full API dump via /api/docs](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/docs-disclosure-endpoints.png)

`GET /api/docs` returns 200 with the entire API surface documented, no authentication required.

![Config disclosure via /api/docs](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/docs-disclosure.png)

At the bottom of the same response, the config block leaks the database host and factory URL.

### Attack 4: CORS misconfiguration

- **Date:** 12/7/26
- **Target:** pizza-service.isaacws.online
- **Classification:** Security Misconfiguration (OWASP A05)
- **Severity:** 1
- **Description:** The server just reflects back whatever `Origin` header you send it in `Access-Control-Allow-Origin`, and it also sets `Access-Control-Allow-Credentials: true`. I sent `GET /api/order/menu` with the origin of `https://evil.com` and it came right back with credentials allowed. That combo means any random malicious site could make logged-in requests as a victim and read the responses back. This is bad because any other site a logged-in user visits could quietly call the pizza API as them and read back private data like their orders and profile.
- **Corrections:** Don't reflect whatever origin comes in. Keep a list of trusted origins, which would just be the pizza site itself.

![CORS reflects attacker origin](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/cors-reflect.png)

Sending `Origin: https://evil.com` is reflected back in `Access-Control-Allow-Origin` with credentials allowed.

### Attack 5: Broken access control

- **Date:** 12/7/26
- **Target:** pizza-service.isaacws.online
- **Classification:** Broken Access Control (OWASP A01)
- **Severity:** 0
- **Description:** I tried to pull the full user list from `GET /api/user` without sending any auth token, hoping anyone could grab everyone's accounts. The server returned a 401, so this one didn't work. The endpoint actually requires auth and an admin role, so access control works great here.
- **Corrections:** Nothing to fix, this one worked the way it should. Just keep requiring auth and admin role on the user list and other admin-only endpoints.

![Access control blocks anonymous user list](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/access-control.png)

## Kallai Dresen Self Pentest
### Attack 1: Unauthenticated Access

| Item           | Result                                                                                                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Date           | December 6, 2026, 10:27 PM MST (December 7, 05:27 UTC)                                                                                                                                                                                                                                     |
| Target         | https://pizza-service.kallai-byu-cs.click                                                                                                                                                                                                                                                  |
| Classification | OWASP Broken Access Control                                                                                                                                                                                                                                                                |
| Severity       | 0 — Unsuccessful                                                                                                                                                                                                                                                                           |
| Description    | Using Burp Suite Repeater, I sent a GET request to `/api/user/me` without an Authorization header to attempt to retrieve protected user information. The server returned HTTP 401 Unauthorized with the response `{"message":"unauthorized"}`. No protected user information was returned. |
| Images         | [Burp Suite request and response](attack-01-unauthenticated-access.png)                                                                                                                                                                                                                    |
| Corrections    | None required for this test. The application correctly rejected the unauthenticated request.                                                                                                                                                                                               |

### Evidence

![Burp Suite Repeater showing the unauthenticated request and HTTP 401 response](attack-01-unauthenticated-access.png)

### Attack 2: JWT Token Tampering

| **Item**       | **Result**                                                                                                                                                                                                                                                                                                                                                                                                                        |
| :------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date           | December 6, 2026, 10:39 PM MST                                                                                                                                                                                                                                                                                                                                                                                                    |
| Target         | https://pizza-service.kallai-byu-cs.click                                                                                                                                                                                                                                                                                                                                                                                         |
| Classification | Authentication Failures (JWT Token Tampering)                                                                                                                                                                                                                                                                                                                                                                                     |
| Severity       | 0 - Unsuccessful                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Description    | Logged into the application using a valid user account and captured an authenticated GET request to `/api/user/me` using Burp Suite. The original JWT returned HTTP 200 OK, confirming that the token was valid. The JWT was then modified and the request was resubmitted using Burp Suite Repeater. The server returned HTTP 401 Unauthorized with the message "unauthorized", preventing access to protected user information. |
| Images         | ![JWT Token Tampering](attack-02-modified-token.png)                                                                                                                                                                                                                                                                                                                                                                              |
| Corrections    | None required for the tested behavior. The application's existing session and JWT validation mechanisms successfully rejected the modified token.                                                                                                                                                                                                                                                                                 |

### Attack 3: Horizontal Privilege Escalation

| **Item**       | **Result**                                                                                                                                                                                                                                                                                                                                                                                         |
| :------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date           | December 6, 2026                                                                                                                                                                                                                                                                                                                                                                                   |
| Target         | pizza-service.kallai-byu-cs.click                                                                                                                                                                                                                                                                                                                                                                  |
| Classification | Horizontal Privilege Escalation (Broken Access Control)                                                                                                                                                                                                                                                                                                                                            |
| Severity       | 1 — Low                                                                                                                                                                                                                                                                                                                                                                                            |
| Description    | Using the authentication token of one authorized user, I was able to successfully modify the name of another user. The application failed to verify that the authentication token belonged to the account being modified. However, this attack required knowing the target user's password, which limited its effectiveness. Both user accounts were created specifically for penetration testing. |
| Images         | [Horizontal Privilege Escalation](horizontalPrivilegeEscalation.png)<br>Successfully modified another user's name using a different user's authentication token and the target user's password.                                                                                                                                                                                                    |
| Corrections    | The repository enforces that non-admin users can update only their own account; knowing another user's password does not replace this authorization check. Added a regression test for cross-account updates and retained the administrator update path.                                                                                                                                           |

### Attack 4: Unauthenticated Franchise Deletion

| **Item**       | **Result**                                                                                                                                                                                                                                                                                                             |
| :------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date           | December 6, 2026                                                                                                                                                                                                                                                                                                       |
| Target         | http://localhost:3000                                                                                                                                                                                                                                                                                                  |
| Classification | OWASP Broken Access Control (Unauthenticated Destructive Action)                                                                                                                                                                                                                                                       |
| Severity       | 2 — Medium                                                                                                                                                                                                                                                                                                             |
| Description    | Using PowerShell, I created a disposable test franchise named `pentest-franchise-20261206` (ID 5). I then sent a DELETE request to `/api/franchise/5` without an Authorization header. The service responded with `{"message":"franchise deleted"}`, confirming that the franchise was deleted without authentication. |
| Images         | [Broken Access Control](attack-04-unauthorized-franchise-deletion.png)<br>Successfully deleted the franchise without an authorization header                                                                                                                                                                           |
| Corrections    | Added authentication and restricted franchise deletion to system administrators. Added tests confirming unauthenticated and non-admin requests are rejected without deleting a franchise.                                                                                                                              |

### Attack 5: Vertical Privilege Escalation

| **Item**       | **Result**                                                                                                                                                                                                                                                       |
| :------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date           | December 6, 2026                                                                                                                                                                                                                                                 |
| Target         | http://localhost:3000                                                                                                                                                                                                                                            |
| Classification | OWASP Broken Access Control (Vertical Privilege Escalation)                                                                                                                                                                                                      |
| Severity       | 0 — Unsuccessful                                                                                                                                                                                                                                                 |
| Description    | Using a valid JWT belonging to a regular diner, I sent a GET request to `/api/user`, an administrator-only endpoint. The service returned HTTP 403 Forbidden with the response `{"message":"unauthorized"}`. No user list or protected information was returned. |
| Images         | [Vertical Privilege Escalation](verticalPrivilegeEscalation.png)                                                                                                                                                                                                 |
| Corrections    | None required for this test. The application correctly rejected the regular diner account's request to access the administrator-only endpoint.                                                                                                                   |


# Peer Attacks

## Isaac Smith attack's Kallai Dresen's site

### Attack 1: Brute force login

- **Date:** 12/7/26
- **Target:** pizza-service.kallai-byu-cs.click
- **Classification:** Identification and Authentication Failures (OWASP A07)
- **Severity:** 3
- **Description:** I sent the `PUT /api/auth` login request for the seed admin account `a@jwt.com` and tried the default password `admin`. It came back with a 200 and a valid admin token, so the default admin credentials still work on his site and nothing stopped the guess.
- **Corrections:** Add rate limiting so an attacker can't get unlimited guesses, and force users to use stronger passwords than the seed defaults. 

![Brute force on Kallai's site](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/peer-bruteforce.png)

`a@jwt.com` / `admin` returns a 200 with an admin token.

### Attack 2: SQL Injection

- **Date:** 12/7/26
- **Target:** pizza-service.kallai-byu-cs.click
- **Classification:** Injection (OWASP A03)
- **Severity:** 0
- **Description:** I sent `GET /api/franchise?page=0&limit=abc` through Burp Repeater to see if the `limit` query parameter gets added straight into the SQL. Unlike my site, this one didn't work, Kallai actually patched it. Instead of a 500 SQL error, the server returned a clean 400 with `Invalid pagination parameters` and no stack trace, so he's validating the pagination input before it hits the query.
- **Corrections:** Nothing to fix here, he already handled it. He validates the `limit`/`page` params and rejects bad input with a 400 instead of letting it reach the SQL, which is exactly the right move.

![SQL injection blocked on Kallai's site](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/peer-sqli.png)

`limit=abc` returns a 400 `Invalid pagination parameters`, no SQL error or stack trace.

### Attack 3: Sensitive information disclosure via /api/docs

- **Date:** 12/7/26
- **Target:** pizza-service.kallai-byu-cs.click
- **Classification:** Security Misconfiguration (OWASP A05)
- **Severity:** 1
- **Description:** I hit `GET /api/docs` without logging in and it dumped the whole API back with a 200, every endpoint, method, and example, same as mine. The `config` block is still in there exposing internal stuff like the database host and factory URL to anyone who asks.
- **Corrections:** Take the `config` block (db host and factory URL) out of the `/api/docs` response, and either lock the docs behind admin auth or turn it off in production.

![/api/docs disclosure on Kallai's site](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/peer-docs.png)

`GET /api/docs` returns 200 with the full API and the config block, no auth needed.

### Attack 4: CORS misconfiguration

- **Date:** 12/7/26
- **Target:** pizza-service.kallai-byu-cs.click
- **Classification:** Security Misconfiguration (OWASP A05)
- **Severity:** 1
- **Description:** I sent `GET /api/order/menu` with `Origin: https://evil.com` and the server reflected it right back as `Access-Control-Allow-Origin: https://evil.com` with `Access-Control-Allow-Credentials: true`. Same as mine, his site trusts whatever origin you send it, so any other site a logged-in user visits could call his API as them and read the responses back.
- **Corrections:** Don't reflect whatever origin comes in. Keep a list of trusted origins and only allow those, or drop `Access-Control-Allow-Credentials` if a wildcard is actually needed.

![CORS test on Kallai's site](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/peer-cors.png)

`Origin: https://evil.com` is reflected back in `Access-Control-Allow-Origin` with credentials allowed.

### Attack 5: Broken access control

- **Date:** 12/7/26
- **Target:** pizza-service.kallai-byu-cs.click
- **Classification:** Broken Access Control (OWASP A01)
- **Severity:** 0
- **Description:** I tried to pull the full user list from `GET /api/user` with no auth token to see if anyone can grab everyone's accounts. It returned a 401 unauthorized, so this one didn't work. His endpoint requires auth and an admin role just like mine, so access control is solid here.
- **Corrections:** Nothing to fix, this one worked the way it should. Keep requiring auth and admin role on the user list and other admin-only endpoints.

![Access control test on Kallai's site](https://github.com/isaacsmith3/jwt-pizza/blob/main/penetrationTests/images/peer-access-control.png)

`GET /api/user` with no token returns 401 unauthorized.

## Kallai Dresen attack's Isaac Smith's site

### Attack 1: Horizontal Privilege Escalation

| Item           | Result |
| -------------- | ------ |
| Date           | December 7, 2026, 9:41 PM MST |
| Target         | https://pizza-service.isaacws.online |
| Classification | OWASP Broken Access Control (A01) — Horizontal Privilege Escalation |
| Severity       | 0 — Unsuccessful |
| Description    | Using a logged-in test user's token, I attempted to change another test user's name. My first request mistakenly used the ID associated with the token, so it targeted the same account and was not a valid horizontal privilege-escalation test. On the correctly targeted cross-account attempt, the API returned HTTP 403 Forbidden with `{"message":"unauthorized"}`. No unauthorized account modification was confirmed. The test accounts and tokens were removed after testing. |
| Images         | [Correctly targeted 403 response](peer-attack-01-horizontal-privilege-escalation-403.png) |
| Corrections    | None required based on this test. The API denied the correctly targeted cross-account change. |

### Attack 2: Non-Admin Franchise Deletion

| Item           | Result |
| -------------- | ------ |
| Date           | December 7, 2026, 8:45 PM MST |
| Target         | https://pizza-service.isaacws.online |
| Classification | OWASP Broken Access Control (A01); Security Misconfiguration (A05) |
| Severity       | 1 — Low |
| Description    | Using a regular test user's bearer token, I attempted `DELETE /api/franchise/2`. The API returned HTTP 403 Forbidden with `unable to delete a franchise`; no successful deletion was observed. The response also exposed a server stack trace and internal file paths. This was an authenticated non-admin request, not an unauthenticated deletion attempt. The screenshot targets franchise ID 2; confirm it was in scope, since the disposable franchise creation response identified ID 3. |
| Images         | [Redacted request and response](peer-attack-02-franchise-deletion-denied.png) |
| Corrections    | The authorization check blocked the deletion. Production error responses should omit stack traces and internal paths, while retaining details in server-side logs. |

### Attack 3: Vertical Privilege Escalation

| Item           | Result |
| -------------- | ------ |
| Date           | December 7, 2026, 8:49 PM MST |
| Target         | https://pizza-service.isaacws.online |
| Classification | OWASP Broken Access Control (A01) — Vertical Privilege Escalation |
| Severity       | 0 — Unsuccessful |
| Description    | Using a regular diner test account's token, I requested `GET /api/user?page=1&limit=5&name=*`, an administrator-only user-list endpoint. The API returned HTTP 403 Forbidden with `{"message":"unauthorized"}` and did not return user records. |
| Images         | [Redacted request and response](peer-attack-03-admin-user-list-denied.png) |
| Corrections    | None required based on this test. The application denied the regular user's request. |

### Attack 4: Unauthenticated Profile Access

| Item           | Result |
| -------------- | ------ |
| Date           | December 7, 2026, 9:19 PM MST |
| Target         | https://pizza-service.isaacws.online |
| Classification | OWASP Broken Access Control (A01) |
| Severity       | 0 — Unsuccessful |
| Description    | I sent `GET /api/user/me` without an Authorization header to check whether protected profile information was accessible without authentication. The API returned HTTP 401 Unauthorized with `{"message":"unauthorized"}` and did not return profile information. |
| Images         | [Burp request and response](peer-attack-04-unauthenticated-profile-denied.png) |
| Corrections    | None required based on this test. The unauthenticated request was rejected. |

### Attack 5: JWT Token Tampering

| Item           | Result |
| -------------- | ------ |
| Date           | December 7, 2026, 9:20 PM MST |
| Target         | https://pizza-service.isaacws.online |
| Classification | OWASP Authentication Failures (A07) — JWT Token Tampering |
| Severity       | 0 — Unsuccessful |
| Description    | I sent `GET /api/user/me` with a deliberately modified JWT. The API returned HTTP 401 Unauthorized with `{"message":"unauthorized"}` and did not return protected profile information. |
| Images         | [Redacted request and response](peer-attack-05-tampered-jwt-denied.png) |
| Corrections    | None required based on this test. The application rejected the modified token. |

# Learning Summary

## Isaac
The biggest takeaway for me was how many different points of attack there exist in just building any normal application. It makes me understand and probably get a taste of just how much security affects all types of applications. I imagine that the complexity and need for more complicated security systems only scale as the application itself gets larger and more complicated. I think the most fascinating one for me was SQL injection, just because I think the idea of being able to execute arbitrary commands on a database seems really dangerous and also very, very powerful. You definitely want to watch out for that one in any part of an application.

On my side, all of my attacks except the fifth one were successful. On Kallai's side, it was all the same, except on the second attack, it did not work for him. He had patched the SQL injection attack on the site before, so my repetition of the attack via Burp Suite did not work. I was also fascinated with the different attack methods that my peer chose. He chose JWT tampering, franchise deletion, PowerShell, and test accounts. He was really drilling into authentication and authorization for checking, basically making sure all endpoints work for the people who are allowed to use them.

On top of that, I learned a different method for manually and repeatedly being able to test different endpoints. It was very nice to use the Burp Suite application to run various attacks and tests, and then be able to repeat those on a different website and see the results. My favorite part was taking a look at the payload and the response over and over again to see what had happened every time I launched an attack.

Going forward, I would definitely take a look at each attack that he made and then apply the proper patch in my application. Overall, it was a great learning exercise, and I found it really fascinating.
## Kallai

These tests taught me to verify both the request and its real effect. In my first horizontal-access attempt, I accidentally used the ID associated with my own token, so the `200` response did not demonstrate access to another account. Once I targeted a different test account, Isaac's API returned `403`; checking the target ID and confirming whether data actually changed are essential parts of a reliable test.

I also learned to distinguish authentication from authorization. My tests found that missing or modified tokens were rejected, and regular users could not access administrator-only endpoints on Isaac's site. In my own application, however, I found cross-account updates and unauthenticated franchise deletion, which showed why authorization must be enforced on the server for each account and destructive action—not just at the interface. I added ownership/admin checks and regression tests.

The other findings showed that security includes more than login and permissions: rate limiting helps resist password guessing; query parameters need safe validation and database handling; production errors should not reveal stack traces; API documentation should not expose deployment details; and credentialed CORS should allow only trusted origins.

Finally, I learned to keep tests bounded and evidence accurate: use disposable accounts and records, record the exact endpoint, identity, status, and resulting state, clean up test data and credentials, and redact tokens and passwords from reports.
