# 📦 Data Loading Guide — ElasticCommerce Dashboard

## Prerequisites

- Docker installed and running
- Node.js (for data generation)
- `curl` and optionally `jq`

---

## STEP 1 — Start Elasticsearch with Docker

```bash
# Pull and run ES 8.x (single-node, security disabled for local dev)
docker run -d \
  --name elasticsearch \
  -p 9200:9200 \
  -e "discovery.type=single-node" \
  -e "xpack.security.enabled=false" \
  -e "ES_JAVA_OPTS=-Xms512m -Xmx512m" \
  elasticsearch:8.13.0

# Verify it's running (may take 30-60 seconds to start)
curl http://localhost:9200
# Expected: {"name":"...", "cluster_name":"docker-cluster", ...}
```

---

## STEP 2 — Create the Index with Mapping

Run this via curl OR paste into Kibana Dev Tools (http://localhost:5601):

```bash
curl -s -XPUT "http://localhost:9200/ecommerce_orders" \
  -H "Content-Type: application/json" \
  -d '{
    "settings": {
      "number_of_shards": 1,
      "number_of_replicas": 0
    },
    "mappings": {
      "properties": {
        "order_id":        { "type": "integer" },
        "customer_id":     { "type": "keyword" },
        "customer_name":   { "type": "text", "fields": { "keyword": { "type": "keyword" } } },
        "product_name":    { "type": "text", "fields": { "keyword": { "type": "keyword" } } },
        "category":        { "type": "text", "fields": { "keyword": { "type": "keyword" } } },
        "unit_price":      { "type": "double" },
        "item_count":      { "type": "integer" },
        "subtotal":        { "type": "double" },
        "discount":        { "type": "double" },
        "shipping_cost":   { "type": "double" },
        "total_amount":    { "type": "double" },
        "status":          { "type": "text", "fields": { "keyword": { "type": "keyword" } } },
        "payment_method":  { "type": "text", "fields": { "keyword": { "type": "keyword" } } },
        "city":            { "type": "text", "fields": { "keyword": { "type": "keyword" } } },
        "rating":          { "type": "integer" },
        "order_date":      { "type": "date", "format": "yyyy-MM-dd" },
        "coupon_code":     { "type": "keyword" }
      }
    }
  }'
```

### Verify mapping:
```bash
curl "http://localhost:9200/ecommerce_orders/_mapping?pretty"
```

---

## STEP 3 — Generate the Dataset

```bash
# In the project root:
node generate_data.js

# Output:
# ✓ bulk_data.ndjson written (5000 orders)
# ✓ sample_100.json written
```

---

## STEP 4 — Load Data via Bulk API

```bash
curl -s \
  -H "Content-Type: application/x-ndjson" \
  -XPOST "http://localhost:9200/_bulk" \
  --data-binary @bulk_data.ndjson \
  | jq '{ errors: .errors, items_count: (.items | length) }'

# Expected output:
# { "errors": false, "items_count": 5000 }
```

### Verify document count:
```bash
curl "http://localhost:9200/ecommerce_orders/_count"
# Expected: {"count":5000, ...}
```

---

## ALTERNATIVE: Load via Kibana Dev Tools Console

1. Start Kibana alongside ES:
```bash
docker run -d \
  --name kibana \
  -p 5601:5601 \
  --link elasticsearch \
  -e "ELASTICSEARCH_HOSTS=http://elasticsearch:9200" \
  kibana:8.13.0
```

2. Open http://localhost:5601 → Dev Tools (hamburger menu → Management → Dev Tools)

3. Paste the mapping from Step 2 into the console and click ▶

4. For bulk loading via Kibana, copy-paste from `bulk_data.ndjson` (it supports NDJSON in the console)

---

## STEP 5 — Start the React Dashboard

```bash
npm install
npm run dev
# Open http://localhost:5173
```

---

## Verification Queries (Run in Kibana or curl)

### Count all orders:
```
GET /ecommerce_orders/_count
```

### Sample 3 documents:
```
GET /ecommerce_orders/_search
{
  "size": 3,
  "query": { "match_all": {} }
}
```

### Test aggregation (total revenue):
```
GET /ecommerce_orders/_search
{
  "size": 0,
  "aggs": {
    "total_revenue": { "sum": { "field": "total_amount" } },
    "avg_order":     { "avg": { "field": "total_amount" } },
    "unique_customers": { "cardinality": { "field": "customer_id" } }
  }
}
```

### Test date histogram:
```
GET /ecommerce_orders/_search
{
  "size": 0,
  "aggs": {
    "orders_per_day": {
      "date_histogram": {
        "field": "order_date",
        "calendar_interval": "day",
        "format": "yyyy-MM-dd"
      },
      "aggs": {
        "daily_revenue": { "sum": { "field": "total_amount" } }
      }
    }
  }
}
```

---

## If Elasticsearch Has Security Enabled (ES 8 default)

If you see a 401 error, either:

**Option A** — Disable security (easiest for local dev):
```bash
docker exec elasticsearch bash -c "echo 'xpack.security.enabled: false' >> /usr/share/elasticsearch/config/elasticsearch.yml"
docker restart elasticsearch
```

**Option B** — Add Authorization header in `src/services/elasticsearch.js`:
```js
const esClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Basic ' + btoa('elastic:YOUR_PASSWORD'),
  },
})
```

**Option C** — Set password via env in docker run:
```bash
-e "ELASTIC_PASSWORD=changeme"
```

---

## Resetting / Re-indexing

```bash
# Delete index
curl -XDELETE "http://localhost:9200/ecommerce_orders"

# Recreate (go back to Step 2)
```

---

## Elasticsearch Query Types Used in This Project

| Query Type | Where Used | Purpose |
|------------|-----------|---------|
| `match_all` | KPI, count | Fetch all documents |
| `range` | Time filter, amount filter | Date/price ranges |
| `term` | Status filter | Exact keyword match |
| `multi_match` with `fuzziness` | Search tab | Full-text fuzzy search |
| `bool.must` | Search | AND conditions |
| `bool.filter` | Search | Filter (no scoring) |
| `bool.should` | High-value query | OR conditions |
| `bool.must_not` | Coupon query | Negation |
| `exists` | Coupon check | Field presence |
| `date_histogram` | Line/bar charts | Time-bucketed aggs |
| `terms` | Categories, products | Group by keyword |
| `range` agg | Spending buckets | Numeric buckets |
| `sum` | Revenue everywhere | Total calculations |
| `avg` | Order value, rating | Mean calculations |
| `min` / `max` | Order bounds | Extremes |
| `cardinality` | Unique customers | Approximate distinct count |
| `value_count` | Order counts | Non-null count |
| `_msearch` | Multi-stats | Batch queries |
| `highlight` | Search results | Snippet highlighting |
| Nested aggs | Revenue per category | Sub-aggregations |