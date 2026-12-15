# REST API — Commerce

38 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## GET /accounttype/{tenant_id} <a id="getv1accounttype"></a>

**List account types**

Returns all account types of the tenant the caller owns or administers (see
Commerce). `GET /accounttype` works the same.

Attributes of each `<accountType>`: `id`; `name` (1-4 characters, e.g. `PROF`);
`uiName` (display name, empty for `FREE`); `size` (storage quota in bytes);
`cloudosPerMonth` (monthly cost in a legacy unit; the prices buyers pay are those of the
account type products); `vatCategory`, only
when it is `e-publication`. The `business` flag is not returned. Every tenant has the
account type `FREE`.

### Request

`GET https://api.cloudbackend.com/v1/accounttype/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of account types |
| `400` | Bad Request — the caller owns or administers no tenant. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<accountTypes>`

*With account types*

```xml
<accountTypes>
  <accountType id="54" name="ACC1" uiName="Account #1" size="123456789" cloudosPerMonth="121314"/>
  <accountType id="55" name="ACC2" uiName="Account #2" size="0" cloudosPerMonth="123"/>
  <accountType id="56" name="ACC3" uiName="Hallåäöß" size="456" cloudosPerMonth="0"/>
  <accountType id="42" name="FREE" uiName="" size="104857600" cloudosPerMonth="0"/>
  <accountType id="57" name="X" uiName="Hallåäöß" size="456" cloudosPerMonth="0"/>
</accountTypes>
```

*New tenant (FREE only)*

```xml
<accountTypes><accountType id='42' name='FREE' uiName='' size='104857600' cloudosPerMonth='0'/></accountTypes>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/accounttype/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /accounttype/{tenant_id} <a id="postv1accounttype"></a>

**Create an account type**

Creates an account type in the tenant the caller owns or administers. A name that
already exists gives `400 Account type already exists`; use `PUT` to change an
existing account type. `POST /accounttype` works the same.

Attributes of `<accountType>`:

| Attribute | Required | Meaning |
|---|---|---|
| `name` | yes | 1-4 characters, no whitespace or control characters, not `NONE`. |
| `uiName` | yes, except for `FREE` | Display name. Must be empty for `FREE`. |
| `size` | no | Storage quota in bytes. |
| `cloudosPerMonth` | no | Monthly cost (legacy unit). Must be `0` for `FREE`. |
| `business` | no | Flag for business accounts. |
| `vatCategory` | no | `standard` (default) or `e-publication`. |

### Request

`POST https://api.cloudbackend.com/v1/accounttype/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |

#### Body

`application/xml` (required), root element `<accountType>`

```xml
<accountType name="CAT1" uiName="Coupon Account Type 1" size="123456789" cloudosPerMonth="121314"/>
```

*Create Account*

```xml
<accountType name="ACC1" uiName="Account #1" size="123456789" cloudosPerMonth="121314" />
```

*Create Account*

```xml
<accountType name="ACC2" uiName="Account #2" size="0" cloudosPerMonth="123" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Account type created |
| `400` | Invalid input |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<accountType>`

```xml
<accountType id="67" name="CAT1" uiName="Coupon Account Type 1" size="123456789" cloudosPerMonth="121314"/>
```

#### `400` · text/plain

*Invalid name format*

```text
Invalid account type name. Must be 1-4 chars and no spaces, tabs or control chars
```

*Missing uiName*

```text
Missing uiName attribute
```

*Name already used*

```text
Account type already exists
```

*FREE with a uiName*

```text
The free account must have an empty uiName attribute
```

*FREE with a cost*

```text
The free account must not cost anything
```

*Unknown vatCategory*

```text
Invalid vatCategory, must be standard or e-publication
```

*Caller owns or administers no tenant*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/accounttype/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<accountType name="CAT1" uiName="Coupon Account Type 1" size="123456789" cloudosPerMonth="121314"/>'
```

---

## DELETE /accounttype/{tenant_id} <a id="deletev1accounttype"></a>

**Delete an account type**

Deletes an account type of the tenant the caller owns or administers, by name
(`<accountType name="…"/>`). The account type is deleted permanently. Deleting a name
that does not exist also returns `204`. `DELETE /accounttype` works the same.

### Request

`DELETE https://api.cloudbackend.com/v1/accounttype/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |

#### Body

`application/xml` (required), root element `<accountType>`

```xml
<accountType name="X" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Account type deleted (or did not exist) |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*FREE can't be deleted*

```text
Can't delete the FREE account type
```

*Caller owns or administers no tenant*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/accounttype/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<accountType name="X" />'
```

---

## PUT /accounttype/{tenant_id} <a id="putv1accounttype"></a>

**Update an account type**

Updates an existing account type of the tenant the caller owns or administers: its
`uiName`, `size` (storage in bytes), `cloudosPerMonth` (monthly cost), `business` flag
and `vatCategory` (`standard` or `e-publication`). The name itself cannot be changed.

Identify the account type with `account_type_id` or, if that is left out, with
`name`. Attributes that are left out keep their current value. The same rules as
on create apply: a non-`FREE` type needs a non-empty `uiName`, and `FREE` must
keep an empty `uiName` and cost nothing.

`PUT /accounttype` works the same. Returns the updated account type.

### Request

`PUT https://api.cloudbackend.com/v1/accounttype/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |

#### Body

`application/xml` (required), root element `<accountType>`

*Identify by id*

```xml
<accountType account_type_id="{account_type_id}" uiName="create1" size="455" cloudosPerMonth="1" />
```

*Identify by name*

```xml
<accountType name="ACC3" uiName="Hallåäöß" size="456" cloudosPerMonth="0" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The updated account type |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `account_type_id` is an account type of another tenant. The caller must be owner or administrator of the tenant the account type belongs to (`X-Error-Code: 7001`). |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<accountType>`

```xml
<accountType id='{account_type_id}' name='ACC3' uiName='create1' size='455' cloudosPerMonth='1'/>
```

#### `400` · text/plain

*Neither account_type_id nor name given*

```text
ID or Name required
```

*Non-FREE type without uiName*

```text
Missing uiName attribute
```

*FREE with a uiName*

```text
The free account must have an empty uiName attribute
```

*FREE with a cost*

```text
The free account must not cost anything
```

*Unknown vatCategory*

```text
Invalid vatCategory, must be standard or e-publication
```

*Storing failed*

```text
Failed to update
```

*Caller is not tenant owner or administrator*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Not owner or admin of the account type's tenant
```

#### `404` · text/plain

```text
AccountType not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/accounttype/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<accountType account_type_id="{account_type_id}" uiName="create1" size="455" cloudosPerMonth="1" />'
```

---

## GET /products/{tenant_id} <a id="getv1products"></a>

**List account type products**

Returns all account type products (price-list entries that sell an
account type) of the tenant the caller owns
or administers (see Commerce). `GET /products` works the same.

Attributes of each `<product>`:

| Attribute | Meaning |
|---|---|
| `id` | Product id (a number). |
| `sub` | `1` for a sub-account add-on of `parent_product_id`, else `0`. |
| `EUR`, `USD`, `SEK`, `NOK`, `DKK`, `GBP` | Price in cents per currency. |
| `account_type_id` | The account type the product sells. |
| `amount` | Quantity. |
| `description`, `name` | Texts. |
| `parent_product_id` | The product a sub-account product belongs to, else `0`. |
| `duration` | Months. |
| `productIdentifier` | Set only for products created from product files; can't be set with `POST`. |
| `vatCategory` | Only when the account type's VAT category is `e-publication`. |

Whether a product is a subscription is not returned.

### Request

`GET https://api.cloudbackend.com/v1/products/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of products. An empty list is `<products></products>`. |
| `400` | Bad Request — the caller owns or administers no tenant. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<products>`

```xml
<products>
  <product id="30" sub="0" EUR="100" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="54" amount="7" description="Product desc #1" parent_product_id="0" duration="8" productIdentifier="account-product2-file" name="name 1a"/>
  <product id="31" sub="0" EUR="1100" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="55" amount="17" description="Product desc #2" parent_product_id="0" duration="18" productIdentifier="account-product3-file" name="name 2a"/>
  <product id="32" sub="0" EUR="2100" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="56" amount="27" description="Product desc #3" parent_product_id="0" duration="28" productIdentifier="account-product4-file" name="name 3a"/>
  <product id="33" sub="0" EUR="4100" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="56" amount="11" description="Product desc #5" parent_product_id="0" duration="5" productIdentifier="account-product5-file" name="name 4b"/>
  <product id="35" sub="0" EUR="200" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="58" amount="1" description="Product desc #6" parent_product_id="0" duration="12" productIdentifier="account-product6-file" name="name 6"/>
  <product id="36" sub="1" EUR="0" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="55" amount="2" description="Product desc #6 (sub accounts)" parent_product_id="35" duration="12" productIdentifier="account-product6-file" name=""/>
  <product id="37" sub="0" EUR="300" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="59" amount="1" description="Product desc #6" parent_product_id="0" duration="12" productIdentifier="account-product6-file" name="name 6"/>
  <product id="38" sub="1" EUR="0" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="55" amount="3" description="Product desc #6 (sub accounts)" parent_product_id="37" duration="12" productIdentifier="account-product6-file" name=""/>
  <product id="39" sub="0" EUR="500" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="60" amount="1" description="Product desc #6" parent_product_id="0" duration="12" productIdentifier="account-product6-file" name="name 6"/>
  <product id="40" sub="1" EUR="0" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="55" amount="5" description="Product desc #6 (sub accounts)" parent_product_id="39" duration="12" productIdentifier="account-product6-file" name=""/>
  <product id="41" sub="0" EUR="700" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="61" amount="1" description="Product desc #6" parent_product_id="0" duration="12" productIdentifier="account-product6-file" name="name 6"/>
  <product id="42" sub="1" EUR="0" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="55" amount="7" description="Product desc #6 (sub accounts)" parent_product_id="41" duration="12" productIdentifier="account-product6-file" name=""/>
  <product id="43" sub="0" EUR="1100" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="62" amount="1" description="Product desc #6" parent_product_id="0" duration="12" productIdentifier="account-product6-file" name="name 6"/>
  <product id="44" sub="1" EUR="0" USD="0" SEK="0" NOK="0" DKK="0" GBP="0" account_type_id="55" amount="11" description="Product desc #6 (sub accounts)" parent_product_id="43" duration="12" productIdentifier="account-product6-file" name=""/>
</products>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/products/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /products/{tenant_id} <a id="postv1products"></a>

**Create or update an account type product**

Creates an account type product (a price-list entry) in the tenant the caller owns or
administers, or updates one when the body carries the `id` of an existing product of
the tenant. Returns the stored product. `POST /products` works the same. The request
needs `Content-Type: text/xml` or `application/xml`.

Body attributes of `<product>`:

- `account_type_id` (required) — an account type of the tenant.
- `EUR`, `USD`, `SEK`, `NOK`, `DKK`, `GBP` — prices in cents per currency (default 0).
- `amount`, `duration` (months), `description`, `name`.
- `sub` — `1` for a sub-account product, `0` (default) otherwise.
- `parent_product_id` — a product of the tenant this one belongs to (default 0).
- `subscription` — `true` for a recurring subscription; when left out, a product
  with `duration="1"` is a subscription and any other duration a one-time payment.
  The response does not return this attribute.
- `id` — set to update an existing product instead of creating one.

`productIdentifier` and `vatCategory` can't be set here (`vatCategory` comes from the
account type).

### Request

`POST https://api.cloudbackend.com/v1/products/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |

#### Body

`application/xml` (required), root element `<product>`

*Create a product*

```xml
<product sub="0" EUR="1" USD="2" SEK="3" NOK="4" DKK="5" GBP="6"
         account_type_id="{account_type_id}" amount="7" description="Product desc #1"
         parent_product_id="0" duration="8" />
```

*Update an existing product*

```xml
<product id="{product_id}" sub="0" EUR="421" USD="422" SEK="423" NOK="424" DKK="425" GBP="426"
         account_type_id="{account_type_id}" amount="427" description="New Product desc #3"
         parent_product_id="0" duration="428" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The stored product |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<product>`

```xml
<product id='{product_id}' sub='0' EUR='1' USD='2' SEK='3' NOK='4' DKK='5' GBP='6' account_type_id='{account_type_id}' amount='7' description='Product desc #1' parent_product_id='0' duration='8' productIdentifier='' name=''/>
```

#### `400` · text/plain

*account_type_id missing*

```text
Missing account_type_id attribute
```

*account_type_id unknown*

```text
Invalid account_type_id attribute
```

*account_type_id of another tenant*

```text
Invalid account_type_id
```

*id unknown or of another tenant (parent_product_id gives `Invalid parent product id`)*

```text
Invalid product id
```

*sub not 0 or 1*

```text
Invalid 'sub' attribute: must be 0 or 1
```

*Caller is not tenant owner or administrator*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/products/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<product sub="0" EUR="1" USD="2" SEK="3" NOK="4" DKK="5" GBP="6"
         account_type_id="{account_type_id}" amount="7" description="Product desc #1"
         parent_product_id="0" duration="8" />'
```

---

## DELETE /products/{tenant_id} <a id="deletev1products"></a>

**Delete an account type product**

Deletes an account type product of the tenant the caller owns or administers,
identified by the `id` attribute of the `<product>` body. A product of another tenant
cannot be deleted (`400 Invalid product id`). `DELETE /products` works the same.

### Request

`DELETE https://api.cloudbackend.com/v1/products/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |

#### Body

`application/xml` (required), root element `<product>`

```xml
<product id="{product_id}"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Product deleted |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*id missing*

```text
Invalid or missing product id
```

*Unknown product or product of another tenant*

```text
Invalid product id
```

*Caller is not tenant owner or administrator*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/products/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<product id="{product_id}"/>'
```

---

## DELETE /cancelSubscription <a id="deletev1cancelSubscription"></a>

**Confirm subscription cancellation**

Confirms the cancellation of the logged-in identity's subscription. The user must
first request cancellation with
`GET /cancelSubscription` and then
follow the link in the email, which eventually calls this API with the code.

The code must match the one issued to the caller and is valid for 24 hours; it is
consumed on success. The subscription is then cancelled with its payment provider
(invoice, PayPal or Stripe).

Works for blocked accounts too. No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/cancelSubscription`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `code` | query | yes | string | Confirmation code from the cancellation email. |
| `reason` | query | no | string | Optional free-text reason for cancelling, passed on with the cancellation request. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Subscription cancelled |
| `400` | Bad Request — `Invalid code` (missing, wrong or older than 24 hours), or `Invalid user id` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — `Could not cancel the subscription` |

#### `400` · text/plain

```text
Invalid code
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Could not cancel the subscription
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/cancelSubscription?code={code}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /cancelSubscription <a id="getv1cancelSubscription"></a>

**Request subscription cancellation**

Requests cancellation of the logged-in identity's subscription. A confirmation code
is created and the tenant's `cancelSubscription` system email is sent to the user
with it. When the user follows the link in the email,
`DELETE /cancelSubscription` is
called to confirm.

If the tenant hasn't added a 'cancel subscription' email, this call fails with 400.
The confirmation code expires after 24 hours.

The body is plain text: `Ok` when the email was triggered, otherwise `Failed`
(still with status 200); the response has no `Content-Type` header. Works for blocked
accounts too. No request body.

### Request

`GET https://api.cloudbackend.com/v1/cancelSubscription`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | `Ok` if the email was triggered, otherwise `Failed` |
| `400` | Bad Request — `This tenant can't cancel subscriptions`, or `Invalid user id` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
Ok
```

#### `400` · text/plain

```text
This tenant can't cancel subscriptions
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/cancelSubscription" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /coupon <a id="getv1coupon"></a>

**Activate or test a coupon**

Activates a coupon code on the caller's own account, or tests whether the caller could use it.
Requires an authenticated user.

Pass exactly one of the query parameters:

- `?activate={code}` activates the coupon on the caller's account. If the account already has
  a coupon from another campaign, it is replaced. The coupon expires on the campaign's expiry
  date, or after the campaign's number of days when it has no fixed expiry date.
- `?testcode={code}` only checks that the coupon exists and that the caller may use it (usage
  limits, activation deadline, target users). Nothing is changed.

If both are given, `activate` wins. The response has no body; 200 means the coupon was
activated or is usable. Not allowed for blocked accounts.

### Request

`GET https://api.cloudbackend.com/v1/coupon`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `activate` | query | no | string | Coupon code to activate on the caller's account. |
| `testcode` | query | no | string | Coupon code to test without activating it. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Coupon activated, or coupon is usable. No response body. |
| `400` | `Invalid coupon-code` (the coupon cannot be used by the caller), or `Missing required parameters` (neither `activate` nor `testcode` given). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | `activate` only: no coupon with that code. |
| `409` | `activate` only: this coupon is already active on the account (`X-Error-Code: 7110`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Invalid coupon-code
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Coupon campaign not found
```

#### `409` · text/plain

```text
Coupon already activated.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/coupon" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /pricelist <a id="getv1pricelist"></a>

**Get price list**

Returns the tenant's products (price plans) with prices, as seen by the logged-in
identity. Requires a logged-in identity; the call is allowed even when the
tenant is blocked for non-payment. For anonymous visitors use
`GET /publicpricelist`.

The tenant is taken from `?source=`, otherwise from the request's tenant
(`tenant` header, `?tenant=`, `tenant` cookie or host name); an unknown tenant
returns `403 tenant not found.` With neither, the default tenant `cloudme` is used.

Without parameters the identity's own coupon discount (if any) and VAT (from
the identity's billing country) are applied. With `country`, VAT is calculated
for that country instead; with `coupon`, that coupon campaign's discount is
applied. If both are given, only `country` is used.

**Response.** `<pricelist>` with one `<product>` per product. When a discount
applies, `<pricelist>` has `discountPercentage`, `expires` (or
`expiresAfterDays`), `activationExpires`, `discountedProductGroup` and
`discountAllProducts`; when VAT applies, `vatPercentage`. Each `<product>` has:
`id`, `sub` (sub-account product, `1`/`0`), `subscription` (`1`/`0`), `name`
(account type name), `product_name`, `typeId`, `typeSize`, `duration` (months),
`cloudosMonth`, `description`, `exclVat` (business product, prices excluding
VAT), `price` (EUR), `discount` (percent), `vat` (EUR VAT), the price in each
currency (`EUR`, `USD`, `SEK`, `NOK`, `DKK`, `GBP`) and its VAT (`vatEUR` …
`vatGBP`), and `amount`. Prices are in cents. A bundle product lists the
products it contains as `<included amount typeId type typeSize description/>`
children.

### Request

`GET https://api.cloudbackend.com/v1/pricelist`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `coupon` | query | no | string | Coupon code whose campaign discount is applied to the prices. Ignored when `country` is also given. An unknown code returns `400`. |
| `country` | query | no | string | Country code used to calculate VAT instead of the identity's billing country. |
| `source` | query | no | string | Tenant name whose products are listed. Defaults to the request's tenant. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Price list |
| `400` | Coupon code not valid for the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Unknown tenant |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<pricelist>`

```xml
<pricelist vatPercentage='{vat_percent}'><product id='{product_id}' sub='0' subscription='1' name='{account_type_name}' product_name='{product_name}' typeId='{type_id}' typeSize='104857600' duration='1' cloudosMonth='1' description='This is product #1' exclVat='false' price='12345' discount='0' vat='{eur_vat}' EUR='12345' USD='{usd_cents}' SEK='{sek_cents}' NOK='{nok_cents}' DKK='{dkk_cents}' GBP='{gbp_cents}' vatEUR='{eur_vat}' vatUSD='{usd_vat}' vatSEK='{sek_vat}' vatNOK='{nok_vat}' vatDKK='{dkk_vat}' vatGBP='{gbp_vat}' amount='1'></product></pricelist>
```

#### `400` · text/plain

```text
Not a valid coupon code
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
tenant not found.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/pricelist" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /publicpricelist <a id="getv1publicpricelist"></a>

**Get public price list**

Returns the tenant's products (price plans) with prices, without logging in —
for example for a pricing page or a sign-up flow. No credentials are needed,
and the call is allowed even when the tenant is blocked for non-payment.

The tenant is taken from `?source=`, otherwise from the request's tenant
(`tenant` header, `?tenant=`, `tenant` cookie or host name); an unknown tenant
returns `403 tenant not found.`

Unlike `GET /pricelist`, no identity is
involved: VAT is only calculated when `country` is given, a discount only
applied when `coupon` is given, and both may be combined.

The response has the same format as `GET /pricelist`: `<pricelist>` (with
`discountPercentage`, `expires`/`expiresAfterDays`, `activationExpires`,
`discountedProductGroup` and `discountAllProducts` when a coupon applies, and
`vatPercentage` when VAT applies) containing one `<product>` per product.
Prices are in cents; see `GET /pricelist` for the product attributes.

### Request

`GET https://api.cloudbackend.com/v1/publicpricelist`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `coupon` | query | no | string | Coupon code whose campaign discount is applied to the prices. An unknown code returns `400`. |
| `country` | query | no | string | Country code used to calculate VAT. Without it no VAT is calculated. |
| `source` | query | no | string | Tenant name whose products are listed. Defaults to the request's tenant. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Price list |
| `400` | Coupon code not valid for the tenant |
| `403` | Unknown tenant |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<pricelist>`

```xml
<pricelist><product id='{product_id}' sub='0' subscription='1' name='{account_type_name}' product_name='{product_name}' typeId='{type_id}' typeSize='104857600' duration='1' cloudosMonth='1' description='This is product #1' exclVat='false' price='12345' discount='0' vat='0' EUR='12345' USD='{usd_cents}' SEK='{sek_cents}' NOK='{nok_cents}' DKK='{dkk_cents}' GBP='{gbp_cents}' vatEUR='0' vatUSD='0' vatSEK='0' vatNOK='0' vatDKK='0' vatGBP='0' amount='1'></product></pricelist>
```

#### `400` · text/plain

```text
Not a valid coupon code
```

#### `403` · text/plain

```text
tenant not found.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/publicpricelist" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /tproducts/{group_id} <a id="getv1tproducts"></a>

**List tenant products**

Lists the tenant products (see Commerce): the products defined as
files in the tenant's `/Settings/Products/` folder, sorted by `id`. The output (the
product elements) is similar to those files. The tenant is the one the caller owns,
otherwise the tenant it belongs to. Any logged-in identity may call it, also a blocked
account.

Each `<product>` has `id` (a string), `description`, `subscription`, `duration`
(months), optionally `project` and `vat_category` (only when it is `e-publication`;
note the spelling differs from `vatCategory` on
account type products), and a
`<price cents="…" currency="EUR"/>` (always EUR). An empty list is
`<products></products>`.

A product file's `<product>` can carry `project="{project_id}"` to link the product to
one of the tenant's projects; a product whose `project` is not a project of the
tenant (or not a number) is skipped when the file is stored. A linked product is
listed with its `project` attribute. Purchases of the product record the project,
and a cart's products decide which Stripe or PayPal account is used, see
`POST /users/{user_id}/purchases`.

`?project={project_id}` lists only the products of that project, and `?project=0`
only the products that aren't linked to a project.

### Request

`GET https://api.cloudbackend.com/v1/tproducts/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored — the products of the caller's tenant (the tenant it owns, otherwise the tenant it belongs to) are listed. `GET /tproducts` works the same. |
| `project` | query | no | integer | Only products linked to this project; `0` for products without a project. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<products>`

```xml
<products>
<product id='prod1' description='This is product #1' subscription='false' duration='0'>
<price cents='12345' currency='EUR' />
</product>
<product id='prod2' description='Another product' subscription='false' duration='0' project='{project_id}'>
<price cents='34' currency='EUR' />
</product>
<product id='sub1' description='A subscription' subscription='true' duration='1'>
<price cents='79999' currency='EUR' />
</product>
</products>
```

#### `400` · text/plain

```text
Invalid value for parameter 'project'
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/tproducts/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/billing <a id="getv1usersbilling"></a>

**Get billing info**

Returns the user's billing information (see Commerce). If none has
been stored yet, defaults are returned: the user's e-mail and empty fields.
`<country>` is the upper-case country code and `<countryFull>` its full name.

`<country>` is always the user's current country, also when billing information was
stored: the user's `/user/country` config value when that is a known country code
(`PUT` sets it); otherwise it is guessed from the user's locale, and `US` if that fails
too.

Only the user itself may call it. The response has no `Content-Type` header; parse it
as XML.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/billing`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Must be the logged-in user. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Billing information |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the logged-in user (`X-Error-Code: 7001`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<billing>`

```xml
<billing>
  <vat></vat>
  <name></name>
  <reference></reference>
  <reference2></reference2>
  <email>test@xcerion.com</email>
  <phone></phone>
  <address></address>
  <city></city>
  <zipCode></zipCode>
  <country>SE</country>
  <countryFull>Sverige</countryFull>
</billing>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/billing" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /users/{user_id}/billing <a id="putv1usersbilling"></a>

**Update billing info**

Stores the user's billing information. `<country>` is required: a country code such
as `SE`, in any case (it is stored upper case). A missing, empty or unknown country
(for example a country name such as `Sweden`) gives `400 Missing or invalid country`.
The other elements are optional.

If `<vat>` (a VAT number) is given, `<name>` must be set too, and the VAT number is
validated. An EU VAT number is checked with VIES; it may be entered with its country
prefix (`DK26121264`; `EL` or `GR` for Greece) and with spaces, dots or dashes, which
are removed before the check. A valid EU VAT number is stored in normalized form
(without country prefix and punctuation) together with the name and address VIES
returns. VAT numbers of non-EU countries are not checked.

Side effect: `<country>` is also stored as the user's `/user/country` config value,
which `GET` then returns.

Only the user itself may call it. The body is not checked for a `Content-Type`.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/billing`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Must be the logged-in user. |

#### Body

`application/xml` (required), root element `<billing>`

```xml
<billing>
  <vat></vat>
  <name></name>
  <reference></reference>
  <reference2></reference2>
  <email>test@xcerion.com</email>
  <phone></phone>
  <address></address>
  <city></city>
  <zipCode></zipCode>
  <country>SE</country>
</billing>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Billing information stored |
| `400` | Bad Request (missing or invalid country, missing required business parameters, invalid VAT number, or the information could not be stored — then the body is empty) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the logged-in user (`X-Error-Code: 7001`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*country missing or not a known country code*

```text
Missing or invalid country
```

*VAT number without name*

```text
Missing required business parameters
```

*VAT number rejected*

```text
Invalid VAT number
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/billing" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<billing>
  <vat></vat>
  <name></name>
  <reference></reference>
  <reference2></reference2>
  <email>test@xcerion.com</email>
  <phone></phone>
  <address></address>
  <city></city>
  <zipCode></zipCode>
  <country>SE</country>
</billing>'
```

---

## GET /users/{user_id}/invoices/{purchase_id} <a id="getv1usersinvoices"></a>

**Get invoice**

Gets one of `{user_id}`'s invoices as HTML, XML or PDF.

`?id=purchase` (the default) takes `{purchase_id}` as a purchase id; `?id=invoice`
takes it as an invoice number, which can also be the number of a usage-based invoice
or a commission invoice of a tenant. `?format=` is `html` (default), `xml` or `pdf`,
in any case.

A commission invoice bills CloudBackend's commission on a tenant's sales of one month
(see `GET /reports/commission/{month}`).
It is in EUR and has one product line per commission rate, described like
`Commission 5 % of sales 20.00 EUR`, with VAT as for a business purchase (reverse
charge, Swedish VAT or the VAT of the owner's country).

Find the ids with
`GET /users/{user_id}/invoices`:
`purchaseId` with `?id=purchase`, or `number` with `?id=invoice`. Purchases that have
no stored invoice number (e.g. PayPal purchases) are listed with a generated number
that `?id=invoice` can't find (`400 Invalid invoice number`); fetch those by
`purchaseId`.

The caller must be the user itself, or an Owner or Administrator of the user's tenant
(the current tenant); `403 Access denied.` otherwise. Owners and Administrators get
the same invoice as the user, both for purchase invoices and usage-based invoices. A
usage-based or commission invoice belongs to the tenant's owner: for any other
`{user_id}` it is not found.

Purchases paid by invoice have an invoice from the start, other purchases once they
are paid. Stripe purchases have no invoice here: Stripe makes their invoices.

An invoice file is generated the first time it is asked for in a format, stored in
CloudBackend's database (no longer in the tenant's `/System/UserInvoices` folder) and
returned unchanged after that. The response body is the file itself.

A usage-based invoice listed with an empty `number` can't be fetched here. `format` is
checked only after the purchase is found, so an unknown purchase with a bad `format`
gives `404`.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/invoices/{purchase_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity the invoice was issued to. |
| `purchase_id` | path | yes | string | A purchase id (`?id=purchase`) or an invoice number (`?id=invoice`). |
| `id` | query | no | string · one of `purchase`, `invoice` · default `purchase` | Whether `{purchase_id}` is a purchase id or an invoice number. |
| `format` | query | no | string · one of `html`, `xml`, `pdf` · default `html` | (optional) Format of the invoice file, case-insensitive. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The invoice file, `text/html`, `application/xml` or `application/pdf` by `format` |
| `400` | Bad Request — `Invalid purchase id`, `Invalid invoice number`, `Invalid id kind` or `Format not supported` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — not the user itself or an Owner or Administrator of the user's tenant |
| `404` | Not Found — not the user's purchase or invoice, or the purchase has no invoice |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<invoice>`

```xml
<invoice><user id='1001'/><purchase><paymentMethod>invoice</paymentMethod>…</purchase>…<products><product price='9900' amount='1' total='9900' description='Pro monthly'/></products>…</invoice>
```

#### `400` · text/plain

```text
Invalid invoice number
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `404` · text/plain

*No such purchase of the user*

```text
No purchase found with that id
```

*A purchase that is not paid by invoice and not paid yet*

```text
No invoice found with that id, the purchase hasn't been paid
```

*A Stripe purchase*

```text
No invoice found with that id, Stripe creates the invoices of Stripe purchases
```

*A usage-based invoice and {user_id} is not the tenant's owner*

```text
No invoice found with that id
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/invoices/{purchase_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/invoices <a id="getv1usersinvoiceslist"></a>

**List invoices**

Lists `{user_id}`'s invoices, newest first.

- By default the unpaid ones: purchases paid by invoice that have not been paid
  yet, plus unpaid usage-based and commission invoices of tenants `{user_id}` owns.
  Credit notes and invoices that have been credited are not listed; an unpaid
  invoice whose credit note has been deleted is listed again.
- `paid=true` lists the paid ones instead: paid purchases (a PayPal subscription
  only once a payment has been received) and paid usage-based and commission
  invoices of tenants `{user_id}` owns. Credit notes are not listed.
- `all=true` lists both, plus credit notes and credited invoices. `all` wins over
  `paid`.

Stripe purchases are never listed: Stripe makes their invoices.

The caller must be the user itself, or an Owner or Administrator of the user's tenant
(the current tenant); `403 Access denied.` otherwise.

Paging: `offset` (default `0`) and `count` (at most `1000`). With `paid` or `all`,
`count` defaults to `100`; the default unpaid list returns every unpaid invoice
unless `count` is given. `total` on `<invoices>` is the number of invoices in the
chosen mode before paging.

Each `<invoice>` has the invoice `number`, the `created`, `due`, `start` and `end`
times (Atom format, UTC), the price in cents (`priceCents`), the `currency`, the
subscription length in months (`durationMonths`), `paid` (`true` or `false`, always
`false` for a credit note), `kind` (`invoice`, `credit-note` or `credited-invoice`)
and either `purchaseId` (an invoice of a purchase) or `usagePurchaseId` (a
usage-based invoice or a commission invoice). A credit note also has `credits`, the
number of the invoice it credits. The `currency` of a purchase invoice is the currency
of the purchase (not always EUR). A usage-based invoice may be listed with an empty
`number`; such an invoice can't be fetched with
`GET /users/{user_id}/invoices/{purchase_id}`.

A commission invoice bills CloudBackend's commission on one month of a tenant's sales
(see `GET /reports/commission/{month}`).
It is listed like a usage-based invoice: `kind='invoice'`, `usagePurchaseId`,
`currency='EUR'`, `durationMonths='1'`, `start` and `end` in the month of the
commissions, and `priceCents` with VAT. The list doesn't tell the two apart; the
invoice itself does. Tenant owners are CloudBackend users, so these invoices are
listed for the owner's user in the `cloudbackend` tenant. A commission invoice still
unpaid 14 days after its `due` date stops the tenant's sales (see
`POST /users/{user_id}/purchases`).

Fetch one invoice as HTML, XML or PDF with
`GET /users/{user_id}/invoices/{purchase_id}`,
passing `purchaseId` (`?id=purchase`) or a usage-based or commission invoice's
`number` (`?id=invoice`).

Works for blocked accounts too. No request body.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/invoices`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity the invoices were issued to. |
| `paid` | query | no | string · one of `true`, `1`, `false`, `0` | (optional) `true` or `1` to list the paid invoices instead of the unpaid ones. |
| `all` | query | no | string · one of `true`, `1`, `false`, `0` | (optional) `true` or `1` to list unpaid and paid invoices, credit notes and credited invoices. |
| `offset` | query | no | integer · default `0` | (optional) Number of invoices to skip. |
| `count` | query | no | integer | (optional) Maximum number of invoices to return, at most 1000. Default 100 with `paid` or `all`; the default unpaid list has no limit unless `count` is given. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Invoices (zero or more), newest first |
| `400` | Bad Request — `count can be at most 1000`, or `Invalid value for parameter '…'` (an `offset` or `count` that is not a number) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — not the user itself or an Owner or Administrator of the user's tenant |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<invoices>`

*Default, unpaid invoices*

```xml
<invoices total='1'>
  <invoice number='CB-1042' created='2026-10-01T08:00:00Z' due='2026-10-31T08:00:00Z' start='2026-10-01T08:00:00Z' end='2026-11-01T08:00:00Z' priceCents='9900' currency='EUR' durationMonths='1' paid='false' kind='invoice' purchaseId='8812'/>
</invoices>
```

*all=true, with a credit note and the invoice it credits*

```xml
<invoices total='3'>
  <invoice number='CB-1057' created='2026-11-02T09:14:00Z' due='2026-12-02T09:14:00Z' start='2026-10-01T08:00:00Z' end='2026-11-01T08:00:00Z' priceCents='-9900' currency='EUR' durationMonths='1' paid='false' kind='credit-note' purchaseId='8840' credits='CB-1042'/>
  <invoice number='CB-1042' created='2026-10-01T08:00:00Z' due='2026-10-31T08:00:00Z' start='2026-10-01T08:00:00Z' end='2026-11-01T08:00:00Z' priceCents='9900' currency='EUR' durationMonths='1' paid='false' kind='credited-invoice' purchaseId='8812'/>
  <invoice number='CB-1031' created='2026-09-01T00:00:00Z' due='2026-09-30T00:00:00Z' start='2026-08-01T00:00:00Z' end='2026-09-01T00:00:00Z' priceCents='4900' currency='EUR' durationMonths='1' paid='true' kind='invoice' usagePurchaseId='77'/>
</invoices>
```

*all=true, a purchase invoice in SEK and a usage-based invoice*

```xml
<invoices total='2'><invoice number='2026100013' created='2026-09-18T12:37:42Z' due='2026-10-18T12:37:42Z' start='2026-09-18T12:37:42Z' end='2027-09-25T12:37:42Z' priceCents='12500' currency='SEK' durationMonths='12' paid='false' kind='invoice' purchaseId='81'/><invoice number='20251000107' created='2025-10-01T09:00:00Z' due='2025-10-31T09:00:00Z' start='2025-09-01T00:00:00Z' end='2025-09-30T00:00:00Z' priceCents='2000' currency='EUR' durationMonths='1' paid='false' kind='invoice' usagePurchaseId='800107'/></invoices>
```

*No invoices*

```xml
<invoices total='0'></invoices>
```

#### `400` · text/plain

```text
count can be at most 1000
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/invoices" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/invoices/{invoice_id}/credit-notes <a id="postv1usersinvoicescreditnotes"></a>

**Credit an invoice**

Credits an issued invoice: a credit note (a new invoice with negated amounts that
refers to the original purchase) is created for `{user_id}` and the action is logged
in the identity's purchase transactions. Only an Owner or Administrator of the
current tenant (the tenant the request is made in) may call it, for a user of that
tenant; `403 Access denied.` otherwise, also when a non-administrator credits its own
invoice.

Only an invoice of one of `{user_id}`'s purchases can be credited, and only once: an
unknown invoice number, another identity's invoice, a usage-based invoice, a credit
note, or an invoice that has already been credited gives
`400 Invoice can't be credited`. Credit note lines show negative prices, matching
their negative totals.

The body is a `<credit-note>` with a required `<reason>` and an optional
`<recordedBy>` naming who credited the invoice. The reason is written to the
transaction log only.

The credited invoice is no longer listed as unpaid. Credit notes and credited
invoices are listed by
`GET /users/{user_id}/invoices?all=true`
(`kind` `credit-note` and `credited-invoice`).

Works for blocked accounts too. The response has no body.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/invoices/{invoice_id}/credit-notes`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity the invoice was issued to. |
| `invoice_id` | path | yes | string | Invoice number (letters, digits, `_` and `-`), e.g. `CB-1042`. |

#### Body

`application/xml` (required), root element `<credit-note>`

```xml
<credit-note>
  <reason>Duplicate order</reason>
  <recordedBy>jane@example.com</recordedBy>
</credit-note>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Invoice credited |
| `400` | Bad Request — `Missing reason`, `Invoice can't be credited`, or a body that is not XML |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not an Owner or Administrator of the current tenant, or `{user_id}` is not a user of it (`X-Error-Code: 7001`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*No reason*

```text
Missing reason
```

*Unknown, another identity's, usage-based, already credited, or a credit note*

```text
Invoice can't be credited
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/invoices/{invoice_id}/credit-notes" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<credit-note>
  <reason>Duplicate order</reason>
  <recordedBy>jane@example.com</recordedBy>
</credit-note>'
```

---

## POST /users/{user_id}/invoices/{invoice_id}/payments <a id="postv1usersinvoicespayments"></a>

**Mark an invoice as paid**

Records a payment for an invoice and marks it as paid. Only an Owner or Administrator
of the current tenant (the tenant the request is made in) may call it, for a user of
that tenant; `403 Access denied.` otherwise. An identity can't mark its own invoices as
paid unless it administers its tenant.

The invoice must be `{user_id}`'s: an invoice of one of its purchases, or for a
usage-based invoice, `{user_id}` must be the tenant's owner. Otherwise the call fails
with `400 Invalid invoice number` and nothing is marked as paid.

The body is a `<payment>` with the `currency` attribute and the children
`<amount>` and `<bankFee>` (in cents), `<paidAt>` (date the money arrived,
`YYYY-MM-DD`) and an optional `<recordedBy>` naming who registered the payment.
`amount`, `bankFee`, `paidAt` and `currency` are required. `amount` and `bankFee` are
32-bit integers; `currency` is stored upper case.

The payment is added to the invoice's payments and logged in the identity's purchase
transactions. For a purchase (subscription) invoice the identity's drive is unlocked.
For a usage-based (tenant) invoice the tenant and its owner are unblocked when no
unpaid invoices remain. A payment dated in a period whose OSS VAT report or monthly
report has already been saved is recorded anyway (the server logs a warning); those
reports are not updated.

The invoice then moves from the default (unpaid) list of
`GET /users/{user_id}/invoices` to
its `paid=true` list.

Works for blocked accounts too. The response has no body.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/invoices/{invoice_id}/payments`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity the invoice was issued to. |
| `invoice_id` | path | yes | string | Invoice number (letters, digits, `_` and `-`), e.g. `CB-1042`. |

#### Body

`application/xml` (required), root element `<payment>`

```xml
<payment currency="EUR">
  <amount>9900</amount>
  <bankFee>150</bankFee>
  <paidAt>2026-10-12</paidAt>
  <recordedBy>jane@example.com</recordedBy>
</payment>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Payment recorded |
| `400` | Bad Request — `Missing payment data`, `Invalid invoice number` or `Failed marking purchase as paid: …` (unknown invoice number) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not an Owner or Administrator of the current tenant, or `{user_id}` is not a user of it (`X-Error-Code: 7001`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Missing payment data
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/invoices/{invoice_id}/payments" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<payment currency="EUR">
  <amount>9900</amount>
  <bankFee>150</bankFee>
  <paidAt>2026-10-12</paidAt>
  <recordedBy>jane@example.com</recordedBy>
</payment>'
```

---

## GET /users/{user_id}/purchases <a id="getv1userspurchases"></a>

**List purchases**

Lists the user's purchases. `amount` on `<purchases>` is the number of purchases.
For each purchase: payment method (`invoice`, `paypal`, `stripe`, or `gift` for a
gift, with price 0), creation time,
invoice number, an optional `<creditedPurchase>` (another `<purchase>`), the time
payment was received (when paid), due date, price in cents with its currency (not
always EUR), and the coupon used (if any).

Only the user itself may call it. The response has no `Content-Type` header; parse it
as XML. The payment processor events of the purchases
(payments, failed payments, refunds, cancelled subscriptions) are listed by
`GET /users/{user_id}/purchase-records`,
which the tenant's Owner and Administrators may call too.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/purchases`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Must be the logged-in user. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The purchases |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the logged-in user (`X-Error-Code: 7001`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<purchases>`

```xml
<purchases amount='2'>
  <purchase id='81'>
    <paymentMethod>invoice</paymentMethod>
    <created>2026-09-18T12:37:42Z</created>
    <invoiceNumber>2026100013</invoiceNumber>
    <paymentDue>2026-10-18T12:37:42Z</paymentDue>
    <price currency='SEK'>12500</price>
  </purchase>
  <purchase id='800222'>
    <paymentMethod>stripe</paymentMethod>
    <created>2026-05-01T00:05:00Z</created>
    <invoiceNumber>2026900222</invoiceNumber>
    <paymentReceived>2026-05-01T00:10:00Z</paymentReceived>
    <paymentDue>2026-05-31T00:05:00Z</paymentDue>
    <price currency='EUR'>1190</price>
  </purchase>
</purchases>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/purchases" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/purchases <a id="postv1userspurchases"></a>

**Create a purchase**

Buys one or more products for the user, optionally with a coupon. A tenant can create
campaigns and coupons by uploading campaign files.

Body elements:

- `paymentMethod` (required): `invoice`, `paypal` or `stripe`.
- `products/product` (one or more): `id` and `amount` (max 100000). A numeric `id`
  is an account type product; a non-numeric `id` is a tenant product. Both kinds can
  not be mixed in one purchase. A user has one account type, so a purchase can hold
  only one account type product (not sub-account products), with `amount` 1.
- `coupon/@code` (optional): coupon code.
- `@sendEmail` (optional): the only supported value is `signup`, which also sends the
  sign-up e-mail.
- `billing` (required): `vat`, `name`, `reference`, `reference2`, `email`, `phone`,
  `address`, `city`, `zipCode`, `country`. `country` is required: a country code
  such as `SE` (any case). If a VAT number is set, `name` must be set too. An EU VAT
  number may be entered with its country prefix (`DK26121264`; `EL` or `GR` for
  Greece) and with spaces, dots or dashes; these are removed before it is checked
  with VIES.
- `currency` (optional): must be `EUR` (the default).
- `returnUrl` (required for `stripe`): where Stripe returns after checkout.
- `uiMode` (optional, `stripe` only): Stripe checkout UI mode, `embedded_page`
  (default), `hosted_page` or `elements`.
- `redirectOnCompletion` (optional, `stripe` with `uiMode` `embedded_page` only):
  `always` or `if_required`.

Tenant products with `amount` 0 are dropped silently. The body is not checked for a
`Content-Type`. Whether invoice payments are allowed, and whether the payment
provider's sandbox is used, follow the current tenant (the tenant the request is made
in).

Payment accounts: account type products are paid to the tenant's Stripe or PayPal
account. Tenant products linked to a project (see
`GET /tproducts/{group_id}`) are paid to the
project's account when the project has Stripe or PayPal credentials of its own, and
to the tenant's account otherwise. Products that would be paid to different accounts
can't be bought together.

Only tenants whose owner has a paid CloudBackend account can sell: when the owner of
the user's tenant has the `FREE` account type, or the owner's paid period ended more
than 14 days ago, the purchase is refused with
`403 Purchases are not available for this tenant`. The same happens while the tenant
has a commission invoice (CloudBackend's commission on the tenant's sales, see
`GET /reports/commission/{month}`)
that is still unpaid 14 days after its due date; sales start again once it is paid.
CloudBackend's own tenants and test tenants can always sell. Renewals and
cancellations of existing subscriptions are not affected.

Invoice payments can be turned off by the tenant with the tenant option
`purchase.invoice.enable` set to `0` (see
`POST /tenantOptions/{tenant_id}`).

Responses by payment method:

- `invoice` (account type products only): `204 No Content`.
- `paypal`: `200` with `<auth url='...' tid='...'/>` for account type products
  (`tid` is the transaction id) or `<auth url='...'/>` for tenant products. Visit the
  URL to pay. The URL is empty when nothing needs to be paid.
- `stripe`: `200` with JSON `{"clientSecret": "..."}` for the Stripe checkout. With
  `uiMode` `hosted_page` the JSON also has `url` (the Stripe Checkout page to send the
  buyer to) and `clientSecret` is empty.

Only the user itself may call it.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/purchases`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Must be the logged-in user. |

#### Body

`application/xml` (required), root element `<purchase>`

*Account type product with PayPal (from the live tests)*

```xml
<purchase>
  <paymentMethod>paypal</paymentMethod>
  <coupon code="13DAYSOFF30"/>
  <products>
    <product id="{product_id}" amount="1"/>
  </products>
  <billing>
    <email>test@xcerion.com</email>
    <country>SE</country>
  </billing>
</purchase>
```

*Tenant products with PayPal (from the live tests)*

```xml
<purchase>
  <paymentMethod>paypal</paymentMethod>
  <products>
    <product id="couponprod1" amount="1"/>
    <product id="couponprod2" amount="2"/>
  </products>
  <billing>
    <email>test@xcerion.com</email>
    <country>SE</country>
  </billing>
</purchase>
```

*Stripe checkout*

```xml
<purchase>
  <paymentMethod>stripe</paymentMethod>
  <returnUrl>https://example.com/checkout/return</returnUrl>
  <products>
    <product id="{product_id}" amount="1"/>
  </products>
  <billing>
    <email>{email}</email>
    <country>SE</country>
  </billing>
</purchase>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Payment URL (PayPal) or client secret (Stripe) |
| `204` | Invoice purchase created |
| `400` | Bad Request (missing products, mixed product kinds, invalid payment method, amount too high, currency not EUR, missing returnUrl, not a valid coupon code, usage based product not supported by the payment method, missing or unknown billing country, VAT number without name, invalid VAT number, more than one account type, products paid to different accounts) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/json

```json
{
 "clientSecret": "{stripe_client_secret}"
}
```

#### `200` · application/xml · `<auth>`

```xml
<auth url='https://www.paypal.com/cgi-bin/webscr?cmd=_xclick-subscriptions&amp;...' tid='{transaction_id}'/>
```

#### `400` · text/plain

*billing/country missing or not a known country code*

```text
Missing or invalid country
```

*More than one account type product, or amount above 1*

```text
Multiple account types
```

*Tenant products paid to different Stripe or PayPal accounts*

```text
Products from different payment accounts
```

*VAT number without name*

```text
Missing required business parameters
```

*VAT number rejected*

```text
Invalid VAT number
```

*No products*

```text
Missing products
```

*Account type products and tenant products together*

```text
Can't buy account type products and tenant products at the same time
```

*amount above 100000*

```text
Amount too high
```

*currency other than EUR*

```text
Currency must be EUR
```

*Unknown paymentMethod*

```text
Invalid payment method
```

*stripe without returnUrl*

```text
Missing returnUrl
```

*invoice with tenant products*

```text
Not supported
```

*invoice with a usage-based product*

```text
Use paymentMethod = paypal/stripe if it's a usage based product
```

*PayPal subscription to a usage-based product without invoice*

```text
PayPal can't be used to subscribe to usage based products with no invoice
```

*Unknown or unusable coupon*

```text
Not a valid coupon code
```

*Unknown uiMode*

```text
Invalid uiMode, must be embedded_page, hosted_page or elements
```

*redirectOnCompletion without uiMode embedded_page*

```text
redirectOnCompletion is only for uiMode embedded_page
```

*Unknown redirectOnCompletion*

```text
Invalid redirectOnCompletion, must be always or if_required
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

*The user's tenant can't be found (rare)*

```text
No signup source
```

*Not the logged-in user*

```text
Access denied.
```

*The tenant's owner doesn't pay for CloudBackend, or the tenant has an overdue commission invoice*

```text
Purchases are not available for this tenant
```

*paymentMethod invoice and the tenant has turned invoices off*

```text
Invoice payments are not enabled for this tenant
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/purchases" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<purchase>
  <paymentMethod>paypal</paymentMethod>
  <coupon code="13DAYSOFF30"/>
  <products>
    <product id="{product_id}" amount="1"/>
  </products>
  <billing>
    <email>test@xcerion.com</email>
    <country>SE</country>
  </billing>
</purchase>'
```

---

## GET /validatevat <a id="getv1validatevat"></a>

**Validate VAT number**

Validates a VAT number. No authentication is required.

For EU countries the number is checked against the European Commission's VIES
`checkVatService` and the fields of its reply are returned. For countries that are
not marked as EU in the server's country table, no check is made: the response
contains the given country code, `valid` is `true` and the other fields are empty.

The result is returned as XML (`text/xml`, root `<validateVatResponse>`) by
default, or as JSON (root `checkVatResponse`) with `?format=json`. All values,
including `valid`, are strings. `address` is the address as VIES returns it, with
its line breaks (`\n` in JSON).

### Request

`GET https://api.cloudbackend.com/v1/validatevat`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `vatnumber` | query | yes | string | VAT number to check, without the country prefix. |
| `countrycode` | query | yes | string | Two-letter country code of the VAT number (for example `SE`). |
| `format` | query | no | string · one of `xml`, `json` · default `xml` | Response format, case-insensitive. `xml` (default) or `json`; anything else returns 400. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Validation result |
| `400` | `vatnumber` or `countrycode` missing, unsupported `format`, or the EU VIES service could not be reached or its reply could not be parsed. A `format` longer than 4 characters is rejected before the other parameters are checked. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/json

```json
{"checkVatResponse": {"countryCode": "SE","vatNumber": "556677889901","requestDate": "2026-10-16+02:00","valid": "true","name": "EXAMPLE AB","address": "STORGATAN 1\n111 22 STOCKHOLM"}}
```

#### `200` · text/xml · `<validateVatResponse>`

```xml
<?xml version="1.0" encoding="UTF-8"?><validateVatResponse><countryCode>SE</countryCode><vatNumber>556677889901</vatNumber><requestDate>2026-10-16+02:00</requestDate><valid>true</valid><name>EXAMPLE AB</name><address>STORGATAN 1
111 22 STOCKHOLM</address></validateVatResponse>
```

#### `400` · text/plain

*vatnumber or countrycode missing*

```text
Vatnumber and countrycode parameters required.
```

*Unsupported format*

```text
Format not supported
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/validatevat?vatnumber={vatnumber}&countrycode={countrycode}"
```

---

## GET /vat-numbers/ <a id="getv1vatnumbers"></a>

**List tenant VAT numbers**

Lists the VAT numbers registered for the tenant the caller owns or administers, each
with the time it became effective (UTC). Older numbers are kept so past VAT reports
stay correct. Only the tenant Owner or an Administrator may call it
(`400 Not owner or admin of tenant` otherwise).

The trailing slash is required: `/vat-numbers` without it is `404`. Works for
blocked tenants too. No request body. The response has no `Content-Type` header;
parse it as XML.

### Request

`GET https://api.cloudbackend.com/v1/vat-numbers/`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | VAT numbers (zero or more) |
| `400` | Bad Request — `Not owner or admin of tenant` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<vat-numbers>`

```xml
<vat-numbers><vat-number><vat_number>SE556000016701</vat_number><effective_from>2000-01-01 00:00:00</effective_from></vat-number></vat-numbers>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/vat-numbers/" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /vat-numbers/ <a id="postv1vatnumbers"></a>

**Add a tenant VAT number**

Registers a VAT number for the tenant the caller owns or administers. Only EU VAT numbers can be added: the
tenant's newest number is the seller's number used for reverse charge, VIES checks
and the OSS report, which all need an EU number.

The number (in `<number>`) is upper-cased and must be at least 3 letters/digits,
starting with the EU country code (`EL` or `GR` for Greece). Spaces, dots and dashes
are not accepted here. A number whose prefix is not an EU country gives
`400 Only EU VAT numbers can be added`. The number is validated with the EU VIES
service before it is stored, and is stored as sent (upper case). It takes effect
from the time it is added (its `effective_from`, inclusive); an OSS VAT report uses
the number in effect at the last second of its quarter. Only the tenant Owner or an
Administrator may call it.

The trailing slash is required. Works for blocked tenants too. The response has no
body.

### Request

`POST https://api.cloudbackend.com/v1/vat-numbers/`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<vat-number>`

```xml
<vat-number>
  <number>SE556677889901</number>
</vat-number>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | VAT number stored |
| `400` | Bad Request — `Invalid VAT number` (malformed or rejected by VIES), `Only EU VAT numbers can be added`, or `Not owner or admin of tenant` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*Malformed, or rejected by VIES*

```text
Invalid VAT number
```

*Not an EU country prefix (e.g. NO or GB)*

```text
Only EU VAT numbers can be added
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/vat-numbers/" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<vat-number>
  <number>SE556677889901</number>
</vat-number>'
```

---

## DELETE /vat-numbers/{vat_number} <a id="deletev1vatnumbers"></a>

**Delete a tenant VAT number (test tenants)**

Deletes a VAT number of the tenant the caller owns or administers (the number is
compared without regard to case). For testing only: the caller must be
Owner or Administrator of a test tenant (`400 Not test tenant` otherwise). Real
tenants keep their VAT number history.

Purchases by businesses fail while the tenant has no VAT number in effect, so the
last number in effect can't be deleted (`409`): add the new number first. Deleting a
number that is not registered also returns `200` as long as another number is in
effect. No request body. The response has no body.

### Request

`DELETE https://api.cloudbackend.com/v1/vat-numbers/{vat_number}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `vat_number` | path | yes | string | The VAT number as stored (upper case), e.g. `SE556677889901`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | VAT number deleted |
| `400` | Bad Request — `Not test tenant` or `Not owner or admin of tenant` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `409` | Conflict — no other VAT number of the tenant is in effect |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
The last VAT number can't be deleted, add the new one first
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/vat-numbers/{vat_number}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /paypalcredentials/{tenant_id} <a id="getv1paypalcredentials"></a>

**Get PayPal credentials**

Gets the PayPal credentials of the tenant the caller owns or administers, or with `?project=` of one of its
projects. The API password and signature are not returned. `handler_id` names the
account's IPN handler, `/paypalhandler_{handler_id}`: the tenant's source id for the
tenant's own account, `{source_id}_{project_id}` for a project's.

A project without PayPal credentials of its own uses the tenant's account; asking for
such a project gives `404`. For a tenant without credentials the attributes are empty
and `is_sandbox` is `false`.

Only an owner or administrator of the tenant can access this. The response has no
`Content-Type` header; parse it as XML.

### Request

`GET https://api.cloudbackend.com/v1/paypalcredentials/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |
| `project` | query | no | integer | Group id of one of the tenant's projects. Left out, `0` or the tenant group's id means the tenant's own account. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | PayPal credentials |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<paypalCredentials>`

```xml
<paypalCredentials business='{email}' api_username='{username}' is_sandbox='false' handler_id='{source_id}_{project_id}'/>
```

#### `400` · text/plain

*project is not a number*

```text
'project' must be a project group id
```

*Caller is not tenant owner or administrator*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

*project is not a project of the tenant*

```text
No such project in the tenant
```

*The project has no PayPal credentials of its own*

```text
PayPal credentials not configured for this project
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/paypalcredentials/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /paypalcredentials/{tenant_id} <a id="postv1paypalcredentials"></a>

**Set PayPal credentials**

Sets or updates the PayPal credentials of the tenant the caller owns or administers, or with `?project=` of
one of its projects. A project with its own credentials gets its own IPN handler,
`/paypalhandler_{source_id}_{project_id}`, and purchases of the project's products
are paid to that account (see
`POST /users/{user_id}/purchases`).

`business`, `api_username`, `api_password` and `api_signature` are required and may
not be empty. `is_sandbox` (`true`, `false`, `1` or `0`, default `false`) selects
PayPal's sandbox for this account.

Only an owner or administrator of the tenant can use this.

### Request

`POST https://api.cloudbackend.com/v1/paypalcredentials/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |
| `project` | query | no | integer | Group id of one of the tenant's projects. Left out, `0` or the tenant group's id means the tenant's own account. |

#### Body

`application/xml` (required), root element `<paypalCredentials>`

```xml
<paypalCredentials business="{email}" api_username="{username}" api_password="{password}" api_signature="{signature}" is_sandbox="false" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Credentials saved |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*A required attribute was empty*

```text
'api_signature' can't be empty
```

*Invalid is_sandbox*

```text
'is_sandbox' must be one of: true, false, 1, 0
```

*project is not a number*

```text
'project' must be a project group id
```

*Caller owns or administers no tenant*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
No such project in the tenant
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/paypalcredentials/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<paypalCredentials business="{email}" api_username="{username}" api_password="{password}" api_signature="{signature}" is_sandbox="false" />'
```

---

## DELETE /paypalcredentials/{tenant_id} <a id="deletev1paypalcredentials"></a>

**Delete PayPal credentials**

Deletes the PayPal credentials of the tenant the caller owns or administers, or with `?project=` of one of
its projects. A deleted project's credentials are kept for its existing
subscriptions, and can be removed here too. After deleting a project's credentials
its products are paid to the tenant's account.

Only an owner or administrator of the tenant can use this.

### Request

`DELETE https://api.cloudbackend.com/v1/paypalcredentials/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. |
| `project` | query | no | integer | Group id of one of the tenant's projects, also a deleted one. Left out, `0` or the tenant group's id means the tenant's own account. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Credentials deleted |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*project is not a number*

```text
'project' must be a project group id
```

*Caller owns or administers no tenant*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
No such project in the tenant
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/paypalcredentials/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /stripecredentials/{tenant_id} <a id="getv1stripecredentials"></a>

**Get Stripe credentials**

Returns the Stripe credentials stored for the tenant the caller owns or administers,
or with `?project=` for
one of its projects. The secrets (`api_key`, `whsec`) are not echoed back; the
publishable key is. `handler_id` names the account's webhook,
`/stripehandler_{handler_id}`: the tenant's source id for the tenant's own account,
`{source_id}_{project_id}` for a project's. Point the Stripe webhook endpoint of the
account at that path.

For the tenant's own account an empty `publishable_key` means none is stored. A
project without Stripe credentials of its own uses the tenant's account; asking for
such a project gives `404`.

The caller must be owner or administrator of the tenant. Compare
`/paypalcredentials/{tenant_id}`. The response has no `Content-Type` header; parse it
as XML. A tenant without a stored key gets for example
`<stripeCredentials publishable_key='' handler_id='538'/>`.

### Request

`GET https://api.cloudbackend.com/v1/stripecredentials/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. `/stripecredentials` works the same. |
| `project` | query | no | integer | Group id of one of the tenant's projects. Left out, `0` or the tenant group's id means the tenant's own account. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Stored Stripe credentials |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<stripeCredentials>`

```xml
<stripeCredentials publishable_key='{stripe_publishable_key}' handler_id='{source_id}_{project_id}'/>
```

#### `400` · text/plain

*project is not a number*

```text
'project' must be a project group id
```

*Caller is not tenant owner or administrator*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

*project is not a project of the tenant*

```text
No such project in the tenant
```

*The project has no Stripe credentials of its own*

```text
Stripe credentials not configured for this project
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stripecredentials/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /stripecredentials/{tenant_id} <a id="postv1stripecredentials"></a>

**Set Stripe credentials**

Stores or replaces the Stripe credentials of the tenant the caller owns or
administers, or with `?project=`
of one of its projects. A project with its own credentials gets its own webhook,
`/stripehandler_{source_id}_{project_id}`, and purchases of the project's products
are paid to that account (see
`POST /users/{user_id}/purchases`).

Attributes of `<stripeCredentials>`:

- `api_key` (required, not empty) — the account's secret or restricted key.
- `whsec` (required, not empty) — the webhook signing secret.
- `is_sandbox` (optional) — `true`, `false`, `1` or `0`, default `false`.
- `publishable_key` (optional) — served to the CloudBackend PaaS checkout. It must
  start with `pk_test_` when `is_sandbox` is true and with `pk_live_` otherwise. An
  empty value clears it; when the attribute is left out the stored key is kept, and
  it must still match `is_sandbox`.

A Stripe account can only be one of the tenant's accounts, because Stripe sends an
account's events to all of its webhook endpoints. Storing the tenant's own account
for a project, or a project's account for another project or for the tenant, is
refused (`400`). The same
key is always detected; a different key of the same account only when Stripe reports
the keys' account ids.

Returns 204 with an empty body on success.

### Request

`POST https://api.cloudbackend.com/v1/stripecredentials/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. `/stripecredentials` works the same. |
| `project` | query | no | integer | Group id of one of the tenant's projects. Left out, `0` or the tenant group's id means the tenant's own account. |

#### Body

`application/xml` (required), root element `<stripeCredentials>`

```xml
<stripeCredentials api_key="{stripe_api_key}" whsec="{stripe_webhook_secret}" publishable_key="{stripe_publishable_key}" is_sandbox="false" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Credentials stored. Empty body. |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*api_key was empty*

```text
'api_key' can't be empty
```

*whsec was empty*

```text
'whsec' can't be empty
```

*Invalid is_sandbox*

```text
'is_sandbox' must be one of: true, false, 1, 0
```

*publishable_key doesn't match is_sandbox*

```text
'publishable_key' must start with pk_live_ when 'is_sandbox' is false
```

*publishable_key left out and the stored one doesn't match is_sandbox*

```text
the stored 'publishable_key' must start with pk_test_ when 'is_sandbox' is true
```

*Caller owns or administers no tenant*

```text
Not owner or admin of tenant
```

*A project given the tenant's own Stripe account*

```text
This is the tenant's Stripe account, a project uses it when it has no Stripe credentials of its own
```

*The account is already another project's*

```text
This Stripe account is already used by project {project_id}
```

*The account is still kept for a deleted project's existing subscriptions*

```text
This Stripe account is still used by deleted project {project_id} for its existing subscriptions. DELETE /v1/stripecredentials?project={project_id} frees it, but Stripe then keeps charging those subscriptions while CloudBackend no longer records their renewals and can't cancel or refund them: cancel them in Stripe first
```

*project is not a number*

```text
'project' must be a project group id
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
No such project in the tenant
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/stripecredentials/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<stripeCredentials api_key="{stripe_api_key}" whsec="{stripe_webhook_secret}" publishable_key="{stripe_publishable_key}" is_sandbox="false" />'
```

---

## DELETE /stripecredentials/{tenant_id} <a id="deletev1stripecredentials"></a>

**Delete Stripe credentials**

Removes the Stripe credentials stored for the tenant the caller owns or administers,
or with `?project=` for
one of its projects. A deleted project's credentials are kept for its existing
subscriptions and can be removed here too; Stripe then keeps charging those
subscriptions, but CloudBackend no longer records their renewals and can't cancel or
refund them, so cancel them in Stripe first. After deleting a project's credentials
its products are paid to the tenant's account. Deleting when nothing is stored also
returns `204`.

### Request

`DELETE https://api.cloudbackend.com/v1/stripecredentials/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored — the tenant the caller owns or administers is used. `/stripecredentials` works the same. |
| `project` | query | no | integer | Group id of one of the tenant's projects, also a deleted one. Left out, `0` or the tenant group's id means the tenant's own account. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Credentials deleted. Empty body. |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*project is not a number*

```text
'project' must be a project group id
```

*Caller owns or administers no tenant*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
No such project in the tenant
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/stripecredentials/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /stripepublishablekey <a id="getv1stripepublishablekey"></a>

**Get the Stripe publishable key**

Returns the Stripe publishable key of the tenant the logged-in identity belongs to, for
a client that embeds Stripe's checkout. It is the key of the same Stripe account the
checkout session is created in. Any identity of the tenant may call it; the key is not
secret. No request body.

With `project`, the key of the account that project's products are bought with: the
project's own Stripe account if it has credentials, otherwise the tenant's.

The tenant Owner or an Administrator sets the key with the `publishable_key` attribute
of `POST /stripecredentials/{tenant_id}`.

### Request

`GET https://api.cloudbackend.com/v1/stripepublishablekey`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `project` | query | no | integer | (optional) A project group id of the tenant. `0` or the tenant group id means the tenant itself. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The publishable key |
| `400` | Bad Request — "'project' must be a project group id" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — "Stripe publishable key not configured", or "No such project in the tenant". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<stripePublishableKey>`

```xml
<stripePublishableKey key='pk_live_51Hxxxxxxxxxxxxxxxx'/>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stripepublishablekey" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /vat-rates/eu <a id="getv1vatrateseu"></a>

**List EU VAT rates for reverse charge**

Lists the active EU countries whose business customers buy from the current tenant
(the tenant the request is made in) without being charged VAT (reverse charge), with
each country's VAT rate in force now for the VAT `category`. Any logged-in identity
may call it (not blocked accounts). The
seller's (tenant's) own country is left out, since businesses there are charged VAT.
Countries are sorted by code and use the VAT-number prefixes, so Greece appears as both
`EL` and `GR`.

`vat` is the rate in hundredths of a percent: `2000` is 20 %, `2550` is 25.5 %.

The response is XML unless the `Accept` header starts with `application/json`. The
tenant must have a VAT number
(`POST /vat-numbers/`), otherwise the
call fails with `500 The seller has no VAT number`. No request body.

### Request

`GET https://api.cloudbackend.com/v1/vat-rates/eu`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `Accept` | header | no | string | `application/json` for JSON; anything else gives XML. |
| `category` | query | no | string · one of `standard`, `e-publication` · default `standard` | VAT category whose rates are listed. Any other value gives `400 Unknown VAT category`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The countries and their rates |
| `400` | Bad Request — unknown `category`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — "The seller has no VAT number", or another server error. |

#### `200` · application/json

```json
{"vat-rates":[{"country":[{"country_code":"AT","vat":"2000"},{"country_code":"BE","vat":"2100"},{"country_code":"FI","vat":"2550"}]}]}
```

#### `200` · application/xml · `<vat-rates>`

```xml
<vat-rates>
  <country>
    <country_code>AT</country_code>
    <vat>2000</vat>
  </country>
  <country>
    <country_code>BE</country_code>
    <vat>2100</vat>
  </country>
  <country>
    <country_code>FI</country_code>
    <vat>2550</vat>
  </country>
</vat-rates>
```

#### `400` · text/plain

```text
Unknown VAT category
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/vat-rates/eu" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Accept: {accept}"
```

---

## GET /purchase-records <a id="getv1purchaserecords"></a>

**List the tenant's purchase records**

Lists the purchase records of the current tenant's buyers, newest first. A purchase
record is written for each completed, failed or refunded Stripe or PayPal payment
and for each cancelled subscription. Records used to be files in the tenant's
`/System/Purchases` and `/System/UserPurchases/{user_id}` folders; they are now
stored in CloudBackend's database and can only be read through this API and
`GET /users/{user_id}/purchase-records`.

Only the Owner and Administrators of the current tenant (the tenant the request is
made in, not the tenant the caller owns) may call it (`403 Access denied.`, X-Error-Code
7001, otherwise; for example a tenant owner logged in to the `cloudbackend` tenant).
They see the whole record, including the payment processor's `fee` and the buyer's
`<user>` element.

Filters (all optional, combined with AND):

- `user`: one buyer's records. A user of another tenant gives an empty list.
- `kind`: `purchase`, `purchase-failed`, `purchase-refunded`,
  `subscription-cancel`, `gift` or `gift-revoked` (`400 Invalid kind` otherwise).
- `start` and `end`: unix epoch seconds (UTC). Records created at or after `start`
  and before `end`. `0` or no value means no limit.

Paging: `offset` (default `0`) and `count` (default `100`, at most `1000`).
`total` on `<purchaseRecords>` is the number of matching records before paging.

Each `<purchaseRecord>` has the record's `id`, `kind`, `created` (Atom format, UTC),
the buyer's `userId` and, when the payment belongs to a purchase, its `purchaseId`.
It holds the record: a `<purchase>` element (kinds `purchase`, `purchase-failed`,
`purchase-refunded`) or a `<subscription-cancel>` element, with
`<paymentProcessor>` (`name` is `stripe` or `paypal`; a completed payment also has
`gross`, `fee`, `currency`, `transactionId`, a subscription's `subscriptionId`, and
for Stripe a `receiptUrl`), a `<refund>` for a refunded payment (`reason` is `refund`
or `chargeback`, `amount`, `currency`, optional `full`, `paymentId`), `<user>`
(`id`, `firstname`, `lastname`, `email`, `payerId`, `country`), one `<product>` per
purchased product and `<vat>`. Characters XML can't hold are dropped. A record that
can't be read is sent as an empty `<purchaseRecord/>` instead of failing the list.

Gifts (an account type given to a user without payment) are recorded as kind `gift`
or `gift-revoked`, holding a `<gift>` or `<gift-revoked>` element (`date`,
`purchaseId`, `by`, optional `expires`) with `<paymentProcessor name='gift' gross='0'
fee='0.00' currency='EUR'/>`, `<user>` and a `<product>` with price `0`.

### Request

`GET https://api.cloudbackend.com/v1/purchase-records`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | query | no | integer | (optional) Only this buyer's records. `0` means all buyers. |
| `kind` | query | no | string · one of `purchase`, `purchase-failed`, `purchase-refunded`, `subscription-cancel`, `gift`, `gift-revoked` | (optional) Only records of this kind. |
| `start` | query | no | integer · default `0` | (optional) Only records created at or after this time, as unix epoch seconds. `0` = no limit. |
| `end` | query | no | integer · default `0` | (optional) Only records created before this time (exclusive), as unix epoch seconds. `0` = no limit. |
| `offset` | query | no | integer · default `0` | (optional) Number of matching records to skip. |
| `count` | query | no | integer · default `100` | (optional) Maximum number of records to return, at most 1000. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The purchase records (zero or more), as the tenant's Owner and Administrators see them |
| `400` | Bad Request — `Invalid kind`, `count can be at most 1000`, `start and end can't be negative`, or `Invalid value for parameter '…'` (a `user`, `start`, `end`, `offset` or `count` that is not a number) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — not an Owner or Administrator of the current tenant |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<purchaseRecords>`

```xml
<purchaseRecords total='2'>
  <purchaseRecord id='312' kind='subscription-cancel' created='2026-11-17T09:40:12Z' userId='1001' purchaseId='8812'><subscription-cancel date="2026-11-17T09:40:12Z" purchaseId="8812"><paymentProcessor name="stripe" subscriptionId="sub_1QxYz2AbCdEf"/><user id="1001" firstname="Ann" lastname="Smith" email="ann@example.com" payerId="cus_R4tUv5WxYz" country="SE"/><product quantity="1" id="pro-monthly" price="9.5" currency="EUR" subscription="1" duration="1" description="Pro monthly"/><vat price="2.38" currency="EUR"/></subscription-cancel></purchaseRecord>
  <purchaseRecord id='311' kind='purchase' created='2026-10-17T09:38:02Z' userId='1001' purchaseId='8812'><purchase type="subscription" date="2026-10-17T09:38:02Z" purchaseId="8812"><paymentProcessor name="paypal" gross="11.88" fee="0.60" currency="EUR" transactionId="5TY12345AB678901C" subscriptionId="I-BW452GLLEP1G"/><user id="1001" firstname="Ann" lastname="Smith" email="ann@example.com" payerId="Q8ZK3V5LXYZ2A" country="SE"/><product quantity="1" id="pro-monthly" price="9.5" currency="EUR" subscription="1" duration="1" description="Pro monthly"/><vat price="2.38" currency="EUR"/></purchase></purchaseRecord>
</purchaseRecords>
```

#### `400` · text/plain

*Unknown kind*

```text
Invalid kind
```

*count over 1000*

```text
count can be at most 1000
```

*start is not a number*

```text
Invalid value for parameter 'start'
```

*Negative start or end*

```text
start and end can't be negative
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/purchase-records" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/purchase-records <a id="getv1userspurchaserecords"></a>

**List a user's purchase records**

Lists `{user_id}`'s purchase records, newest first: one per completed, failed or
refunded Stripe or PayPal payment, per cancelled subscription and per gift (kinds
`gift` and `gift-revoked`). Records used to be
files in `/System/UserPurchases/{user_id}`; they are now stored in CloudBackend's
database.

The caller must be the user itself, or an Owner or Administrator of the user's tenant
(the current tenant); `403 Access denied.` otherwise, also for an unknown user.

What the caller sees:

- The user itself (the buyer) gets each record without the payment processor's
  `fee` and without the `<user>` element (name, e-mail, payment processor customer
  id). This also applies when an Owner or Administrator lists their own records.
- The tenant's Owner and Administrators get the whole record, as with
  `GET /purchase-records`.

Takes the same `kind`, `start`, `end`, `offset` and `count` parameters, with the same
errors, as `GET /purchase-records`; see there for the record format. `total` on
`<purchaseRecords>` is the number of matching records before paging.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/purchase-records`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The buyer. |
| `kind` | query | no | string · one of `purchase`, `purchase-failed`, `purchase-refunded`, `subscription-cancel`, `gift`, `gift-revoked` | (optional) Only records of this kind. |
| `start` | query | no | integer · default `0` | (optional) Only records created at or after this time, as unix epoch seconds. `0` = no limit. |
| `end` | query | no | integer · default `0` | (optional) Only records created before this time (exclusive), as unix epoch seconds. `0` = no limit. |
| `offset` | query | no | integer · default `0` | (optional) Number of matching records to skip. |
| `count` | query | no | integer · default `100` | (optional) Maximum number of records to return, at most 1000. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The user's purchase records (zero or more); the buyer's own view shown |
| `400` | Bad Request — `Invalid kind`, `count can be at most 1000`, `start and end can't be negative`, or `Invalid value for parameter '…'` (a `start`, `end`, `offset` or `count` that is not a number) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — not the user itself or an Owner or Administrator of the user's tenant |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<purchaseRecords>`

*Called by the user itself (no fee, no user)*

```xml
<purchaseRecords total='1'>
  <purchaseRecord id='311' kind='purchase' created='2026-10-17T09:38:02Z' userId='1001' purchaseId='8812'><purchase type="subscription" date="2026-10-17T09:38:02Z" purchaseId="8812"><paymentProcessor name="paypal" gross="11.88" currency="EUR" transactionId="5TY12345AB678901C" subscriptionId="I-BW452GLLEP1G"/><product quantity="1" id="pro-monthly" price="9.5" currency="EUR" subscription="1" duration="1" description="Pro monthly"/><vat price="2.38" currency="EUR"/></purchase></purchaseRecord>
</purchaseRecords>
```

*Called by an Owner or Administrator of the user's tenant*

```xml
<purchaseRecords total='1'>
  <purchaseRecord id='311' kind='purchase' created='2026-10-17T09:38:02Z' userId='1001' purchaseId='8812'><purchase type="subscription" date="2026-10-17T09:38:02Z" purchaseId="8812"><paymentProcessor name="paypal" gross="11.88" fee="0.60" currency="EUR" transactionId="5TY12345AB678901C" subscriptionId="I-BW452GLLEP1G"/><user id="1001" firstname="Ann" lastname="Smith" email="ann@example.com" payerId="Q8ZK3V5LXYZ2A" country="SE"/><product quantity="1" id="pro-monthly" price="9.5" currency="EUR" subscription="1" duration="1" description="Pro monthly"/><vat price="2.38" currency="EUR"/></purchase></purchaseRecord>
</purchaseRecords>
```

*No records*

```xml
<purchaseRecords total='0'></purchaseRecords>
```

#### `400` · text/plain

```text
Invalid kind
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/purchase-records" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /commission-rates <a id="getv1commissionrates"></a>

**List the commission rates of the tenant's sales**

Lists the commission rules in force now that can apply to the sales of the tenant the
caller owns or administers.

CloudBackend takes a commission on each payment the tenant's buyers make for the
tenant's account types and products (by Stripe, PayPal or invoice): a percentage of
the price without VAT. The payment processor's fee is not deducted, and a refund takes
back the commission of the refunded part. Each line of a payment gets the rate of the
most specific rule that matches it and was in force when the payment was received.
A rule for this tenant beats the general ones; after that a rule naming a product
beats one naming a project, then the item kind, the payment method and the owner's
account type. A line that no rule matches has no commission. The rules are set by
CloudBackend and can't be changed with the API.

The commissions of a month are invoiced to the tenant's owner as a commission invoice
(see `GET /users/{user_id}/invoices`).
A month whose commissions add up to less than 1 EUR is carried over to a later month.
Each payment's commission is listed by
`GET /reports/commission/{month}`.

`<commissionRates>` has the tenant id (`tenant`) and the tenant owner's CloudBackend
account type (`ownerAccountType`, e.g. `PROF`; empty if unknown). Each `<rule>`, in
id order, has:

- `id`: the rule's id.
- `rate`: the commission in percent with two decimals: `5.00` is 5 %, `2.50` is 2.5 %.
- `from`: when the rule came into force, `YYYY-MM-DD HH:MM:SS` (UTC).
- What the rule is limited to. A missing attribute matches anything:
  - `tenant`: only this tenant's sales.
  - `ownerAccountType`: only while the tenant's owner has this account type.
  - `project`: only sales of products of this project (group id).
  - `kind`: `account-type` (account type products), `product` (tenant products), or
    empty for lines that are neither.
  - `product`: the tenant product id or account type name.
  - `paymentMethod`: `invoice`, `paypal` or `stripe`.

Rules of other tenants and rules for another owner account type are not listed.

Only the tenant Owner or an Administrator may call it
(`400 Not owner or admin of tenant` otherwise). The trailing slash is optional.
Works for blocked tenants too. No request body.

### Request

`GET https://api.cloudbackend.com/v1/commission-rates`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The commission rules in force (zero or more) |
| `400` | Bad Request — the caller is not owner or administrator of a tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<commissionRates>`

```xml
<commissionRates tenant='762' ownerAccountType='PROF'>
  <rule id='1' rate='10.00' from='2025-11-01 00:00:00'/>
  <rule id='2' rate='5.00' tenant='762' from='2025-11-01 00:00:00'/>
  <rule id='4' rate='2.50' tenant='762' kind='product' paymentMethod='invoice' from='2026-01-01 00:00:00'/>
</commissionRates>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/commission-rates" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /reports/commission/{month} <a id="getv1reportscommission"></a>

**Get the tenant's commission report of a month**

Lists the commission CloudBackend takes on each payment to the tenant the caller owns
or administers
received in a calendar month (UTC), with the month's totals in EUR. Refunds are
payments too: they have negative amounts and take back their share of the commission.
The rules are described under
`GET /commission-rates`.

A payment is listed once its commission has been computed, which CloudBackend does
once a day, so the newest payments may not be listed yet. A month without payments
gives an empty `<commissionReport>`.

`<commissionReport>` has the `month`, the `tenant` id, `currency` (always `EUR`),
`sales` (the prices without VAT, in EUR) and `commission` (in EUR). Amounts have two
decimals.

Each `<payment>`, oldest first, has its `id`, when it was `received`
(`YYYY-MM-DD HH:MM:SS`, UTC), the buyer (`user`), the `purchase` id, the
`paymentMethod` (`invoice`, `paypal` or `stripe`), the payment processor's
`transaction` id, for a refund `refunds` (the transaction id of the refunded payment),
and the payment's `currency` and `total` (with VAT).

Each `<line>` of a payment has:

- `line`: the purchased line's number, from `0`.
- `kind`: `account-type`, `product` or empty; `product`: the product id or account
  type name, or empty; `project`: the project's group id, `0` for none.
- `base`: the price without VAT in the payment's currency, `rate`: the commission in
  percent, `commission`: the commission in the payment's currency.
- `eurRate`: the ECB rate used, units of the payment's currency per EUR (`1` for
  EUR); `baseEur` and `commissionEur`: the same amounts in EUR.
- `billed`: the month (`YYYY-MM`) of the commission invoice the line was billed on.
  Missing while the line is not billed yet, e.g. a month under 1 EUR that is carried
  over.

Only the tenant Owner or an Administrator may call it
(`400 Not owner or admin of tenant` otherwise). The trailing slash is optional.
Works for blocked tenants too. No request body.

### Request

`GET https://api.cloudbackend.com/v1/reports/commission/{month}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `month` | path | yes | string · pattern `^[0-9]{4}-(0[1-9]\|1[0-2])$` | The month, `YYYY-MM` (e.g. `2025-10`). Any other value gives `404 Unknown API endpoint`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The month's commissions |
| `400` | Bad Request — the caller is not owner or administrator of a tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — `{month}` is not a valid `YYYY-MM` month |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<commissionReport>`

*Three payments and a refund at 5 %*

```xml
<commissionReport month='2025-10' tenant='762' currency='EUR' sales='20.00' commission='1.00'>
  <payment id='12' received='2025-10-03 10:00:00' user='3' purchase='800201' paymentMethod='paypal' transaction='PAYPAL800201' currency='EUR' total='12.55'>
    <line line='0' kind='' product='' project='0' base='10.00' rate='5.00' commission='0.50' eurRate='1' baseEur='10.00' commissionEur='0.50' billed='2025-10'/>
  </payment>
  <payment id='13' received='2025-10-06 10:00:00' user='3' purchase='800202' paymentMethod='stripe' transaction='pi_monthly800202' currency='EUR' total='12.50'>
    <line line='0' kind='' product='' project='0' base='10.00' rate='5.00' commission='0.50' eurRate='1' baseEur='10.00' commissionEur='0.50' billed='2025-10'/>
  </payment>
  <payment id='16' received='2025-10-07 10:00:00' user='3' purchase='800203' paymentMethod='stripe' transaction='pi_monthly800203' currency='EUR' total='10.00'>
    <line line='0' kind='' product='' project='0' base='10.00' rate='5.00' commission='0.50' eurRate='1' baseEur='10.00' commissionEur='0.50' billed='2025-10'/>
  </payment>
  <payment id='17' received='2025-10-20 10:00:00' user='3' purchase='800203' paymentMethod='stripe' transaction='re_monthly800203' refunds='pi_monthly800203' currency='EUR' total='-10.00'>
    <line line='0' kind='' product='' project='0' base='-10.00' rate='5.00' commission='-0.50' eurRate='1' baseEur='-10.00' commissionEur='-0.50' billed='2025-10'/>
  </payment>
</commissionReport>
```

*A month without payments*

```xml
<commissionReport month='2025-09' tenant='762' currency='EUR' sales='0.00' commission='0.00'></commissionReport>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Unknown API endpoint
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/reports/commission/{month}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /reports/invalid-vat-numbers <a id="getv1reportsinvalidvatnumbers"></a>

**List buyers with invalid VAT numbers**

Lists the buyers of the tenant the caller owns or administers whose current billing VAT
number the EU VIES service
said is invalid in its latest answer.

CloudBackend checks a VAT number with VIES when the billing information is saved or a
purchase is made, and checks again, about every 30 days, the reverse-charged numbers
of buyers with an active subscription. A check that VIES could not answer doesn't
count. A buyer whose number is invalid is still reverse charged: their subscription
is not changed, so the tenant may want to contact them.

Each `<vatNumber>`, latest check first, has the buyer's `user` id and `username`, the
billing `name`, the VAT `number` as entered, the `country` (VIES country code, `EL`
for Greece), when it was `checked` (`YYYY-MM-DD HH:MM:SS`, UTC), why it was checked
(`reason`: `billing`, `usage-invoice` or `recheck`), and `lastValid`, the last time
VIES said the same number was valid (missing if never). Deleted users are left out.

Only the tenant Owner or an Administrator may call it
(`400 Not owner or admin of tenant` otherwise). The trailing slash is optional.
Works for blocked tenants too. No request body.

### Request

`GET https://api.cloudbackend.com/v1/reports/invalid-vat-numbers`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The buyers with an invalid VAT number (zero or more) |
| `400` | Bad Request — the caller is not owner or administrator of a tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<invalidVatNumbers>`

*One buyer whose number was valid before*

```xml
<invalidVatNumbers tenant='762'>
  <vatNumber user='4021' username='buyer@example.com' name='Example GmbH' number='DE123456789' country='DE' checked='2026-11-19 03:12:40' reason='recheck' lastValid='2026-10-18 03:10:02'/>
</invalidVatNumbers>
```

*No invalid numbers*

```xml
<invalidVatNumbers tenant='762'></invalidVatNumbers>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/reports/invalid-vat-numbers" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---
