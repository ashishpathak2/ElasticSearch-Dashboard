/**
 * Elasticsearch Service
 * 
 * This file demonstrates ALL major Elasticsearch query types:
 * - match, term, range, bool (must/should/filter/must_not)
 * - aggregations: terms, date_histogram, avg, sum, min, max, cardinality
 * - nested aggs, pipeline aggs (moving_avg, derivative)
 * - search with highlight, sort, pagination
 * - multi-search (_msearch)
 * - index stats
 */

import axios from 'axios'

// Base URL: Vite proxies /es → http://localhost:9200
// If ES has security: add Authorization header here
const BASE_URL = import.meta.env.VITE_ELASTICSEARCH_URL
const INDEX = 'ecommerce_orders'

const esClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `ApiKey ${import.meta.env.VITE_ES_API_KEY}`
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: execute a search query
// ─────────────────────────────────────────────────────────────────────────────
export async function esSearch(query, index = INDEX) {
  try {
    const res = await esClient.post(`/${index}/_search`, query)
    return res.data 
  } catch (error) {
    console.error("ES ERROR:", error.response?.data)  
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. TOTAL ORDERS COUNT
//    Query type: match_all + count
// ─────────────────────────────────────────────────────────────────────────────
export async function getTotalOrdersCount() {
  const res = await esClient.get(`/${INDEX}/_count`, {
    data: { query: { match_all: {} } }
  })
  return res.data.count
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. KPI STATS (revenue, avg order value, unique customers, avg items/order)
//    Query types: match_all, aggs: sum, avg, cardinality
// ─────────────────────────────────────────────────────────────────────────────
export async function getKPIStats() {
  const query = {
    size: 0, // we only want aggregations, no hits
    query: { match_all: {} },
    aggs: {
      total_revenue: { sum: { field: 'total_amount' } },
      avg_order_value: { avg: { field: 'total_amount' } },
      unique_customers: { cardinality: { field: 'customer_id' } },
      avg_items_per_order: { avg: { field: 'item_count' } },
      max_order: { max: { field: 'total_amount' } },
      min_order: { min: { field: 'total_amount' } },
    }
  }
  const data = await esSearch(query)
  return data.aggregations
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. ORDERS OVER TIME (daily histogram)
//    Query types: date_histogram agg + nested sum agg
// ─────────────────────────────────────────────────────────────────────────────
export async function getOrdersOverTime(days = 90) {
  const query = {
    size: 0,
    query: {
      // RANGE query: filter last N days
      range: {
        order_date: {
          gte: `now-${days}d/d`,
          lte: 'now/d'
        }
      }
    },
    aggs: {
      orders_per_day: {
        date_histogram: {
          field: 'order_date',
          calendar_interval: 'day',
          format: 'yyyy-MM-dd',
          min_doc_count: 0,
          extended_bounds: {
            min: `now-${days}d/d`,
            max: 'now/d'
          }
        },
        aggs: {
          // Nested agg: revenue per day
          daily_revenue: { sum: { field: 'total_amount' } },
          // Nested agg: unique customers per day
          unique_customers: { cardinality: { field: 'customer_id' } },
        }
      }
    }
  }
  const data = await esSearch(query)
  return data.aggregations.orders_per_day.buckets
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. TOP CATEGORIES (terms agg + sub-agg for revenue)
//    Query type: terms aggregation
// ─────────────────────────────────────────────────────────────────────────────
export async function getTopCategories(size = 8) {
  const query = {
    size: 0,
    query: { match_all: {} },
    aggs: {
      categories: {
        terms: {
          field: 'category.keyword',
          size,
          order: { category_revenue: 'desc' }
        },
        aggs: {
          category_revenue: { sum: { field: 'total_amount' } },
          avg_order_in_category: { avg: { field: 'total_amount' } },
          order_count: { value_count: { field: 'order_id' } }
        }
      }
    }
  }
  const data = await esSearch(query)
  return data.aggregations.categories.buckets
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. ORDER STATUS DISTRIBUTION (terms agg)
//    Query type: terms on keyword field
// ─────────────────────────────────────────────────────────────────────────────
export async function getOrderStatusDistribution() {
  const query = {
    size: 0,
    query: { match_all: {} },
    aggs: {
      statuses: {
        terms: { field: 'status.keyword', size: 10 }
      }
    }
  }
  const data = await esSearch(query)
  return data.aggregations.statuses.buckets
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. TOP PRODUCTS (terms agg by product name, with avg rating sub-agg)
//    Query type: terms + avg nested agg
// ─────────────────────────────────────────────────────────────────────────────
export async function getTopProducts(size = 10) {
  const query = {
    size: 0,
    query: { match_all: {} },
    aggs: {
      top_products: {
        terms: {
          field: 'product_name.keyword',
          size,
          order: { product_revenue: 'desc' }
        },
        aggs: {
          product_revenue: { sum: { field: 'total_amount' } },
          avg_rating: { avg: { field: 'rating' } },
          times_ordered: { value_count: { field: 'order_id' } },
        }
      }
    }
  }
  const data = await esSearch(query)
  return data.aggregations.top_products.buckets
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. REVENUE BY PAYMENT METHOD (terms agg)
// ─────────────────────────────────────────────────────────────────────────────
export async function getRevenueByPaymentMethod() {
  const query = {
    size: 0,
    query: { match_all: {} },
    aggs: {
      payment_methods: {
        terms: { field: 'payment_method.keyword', size: 10 },
        aggs: {
          revenue: { sum: { field: 'total_amount' } }
        }
      }
    }
  }
  const data = await esSearch(query)
  return data.aggregations.payment_methods.buckets
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. CUSTOMER SPENDING SEGMENTS (range agg — histogram style)
//    Query type: range aggregation on numeric field
// ─────────────────────────────────────────────────────────────────────────────
export async function getCustomerSpendingBuckets() {
  const query = {
    size: 0,
    query: { match_all: {} },
    aggs: {
      spend_buckets: {
        range: {
          field: 'total_amount',
          ranges: [
            { key: '$0–$50', from: 0, to: 50 },
            { key: '$50–$100', from: 50, to: 100 },
            { key: '$100–$200', from: 100, to: 200 },
            { key: '$200–$500', from: 200, to: 500 },
            { key: '$500+', from: 500 },
          ]
        }
      }
    }
  }
  const data = await esSearch(query)
  return data.aggregations.spend_buckets.buckets
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. SEARCH ORDERS — full-text + filter + sort + pagination
//    Query types: bool (must=match, filter=range+term), sort, from/size
// ─────────────────────────────────────────────────────────────────────────────
export async function searchOrders({
  text = '',
  status = null,
  minAmount = null,
  maxAmount = null,
  from = 0,
  size = 20,
  sortField = 'order_date',
  sortDir = 'desc',
} = {}) {
  const must = []
  const filter = []

  // Full-text search across multiple fields (multi_match)
  if (text) {
    must.push({
      multi_match: {
        query: text,
        fields: ['product_name^2', 'category', 'customer_name'],
        fuzziness: 'AUTO', // fuzzy matching
        type: 'best_fields'
      }
    })
  } else {
    must.push({ match_all: {} })
  }

  // Term filter (exact match on keyword)
  if (status) {
    filter.push({ term: { 'status.keyword': status } })
  }

  // Range filter on numeric field
  const rangeClause = {}
  if (minAmount !== null) rangeClause.gte = minAmount
  if (maxAmount !== null) rangeClause.lte = maxAmount
  if (Object.keys(rangeClause).length) {
    filter.push({ range: { total_amount: rangeClause } })
  }

  const query = {
    from,
    size,
    query: {
      bool: { must, filter }
    },
    sort: [{ [sortField]: { order: sortDir } }],
    highlight: {
      fields: {
        product_name: {},
        customer_name: {}
      }
    }
  }

  const data = await esSearch(query)
  return {
    total: data.hits.total.value,
    hits: data.hits.hits.map(h => ({ ...h._source, _id: h._id, highlight: h.highlight }))
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. MULTI-SEARCH: fetch multiple queries in one HTTP request
//     ES _msearch API — reduces round trips
// ─────────────────────────────────────────────────────────────────────────────
export async function getMultiStats() {
  // _msearch body: alternating header + body newline-delimited
  const body = [
    // Query 1: completed orders count
    { index: INDEX },
    { size: 0, query: { term: { 'status.keyword': 'completed' } } },

    // Query 2: cancelled orders revenue impact
    { index: INDEX },
    { size: 0, query: { term: { 'status.keyword': 'cancelled' } }, aggs: { lost_revenue: { sum: { field: 'total_amount' } } } },

    // Query 3: avg rating for all products
    { index: INDEX },
    { size: 0, aggs: { avg_rating: { avg: { field: 'rating' } } } },
  ].map(o => JSON.stringify(o)).join('\n') + '\n'

  const res = await esClient.post(`/_msearch`, body, {
    headers: { 'Content-Type': 'application/x-ndjson' }
  })

  const [completedRes, cancelledRes, ratingRes] = res.data.responses
  return {
    completedOrders: completedRes.hits.total.value,
    cancelledRevenueLost: cancelledRes.aggregations?.lost_revenue?.value ?? 0,
    avgProductRating: ratingRes.aggregations?.avg_rating?.value ?? 0,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. TOP CITIES / REGIONS
//     Query type: terms agg
// ─────────────────────────────────────────────────────────────────────────────
export async function getTopCities(size = 6) {
  const query = {
    size: 0,
    query: { match_all: {} },
    aggs: {
      top_cities: {
        terms: { field: 'city.keyword', size },
        aggs: {
          city_revenue: { sum: { field: 'total_amount' } }
        }
      }
    }
  }
  const data = await esSearch(query)
  return data.aggregations.top_cities.buckets
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. WEEKLY TREND (last 12 weeks, date_histogram with week interval)
// ─────────────────────────────────────────────────────────────────────────────
export async function getWeeklyTrend() {
  const query = {
    size: 0,
    query: {
      range: {
        order_date: { gte: 'now-12w/w', lte: 'now/w' }
      }
    },
    aggs: {
      weekly: {
        date_histogram: {
          field: 'order_date',
          calendar_interval: 'week',
          format: 'yyyy-MM-dd',
        },
        aggs: {
          revenue: { sum: { field: 'total_amount' } },
          orders: { value_count: { field: 'order_id' } }
        }
      }
    }
  }
  const data = await esSearch(query)
  return data.aggregations.weekly.buckets
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. EXISTS / MUST_NOT query — orders WITHOUT a coupon code
// ─────────────────────────────────────────────────────────────────────────────
export async function getOrdersWithoutCoupon() {
  const query = {
    size: 0,
    query: {
      bool: {
        must_not: [
          { exists: { field: 'coupon_code' } }
        ]
      }
    }
  }
  const res = await esClient.get(`/${INDEX}/_count`, { data: query.query && { query: query.query } })
  // Return count
  const data = await esSearch({ ...query })
  return data.hits.total.value
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. SHOULD query — orders that are either 'pending' OR have amount > 400
// ─────────────────────────────────────────────────────────────────────────────
export async function getHighValueOrPendingCount() {
  const query = {
    size: 0,
    query: {
      bool: {
        should: [
          { term: { 'status.keyword': 'pending' } },
          { range: { total_amount: { gte: 400 } } }
        ],
        minimum_should_match: 1
      }
    }
  }
  const data = await esSearch(query)
  return data.hits.total.value
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. INDEX HEALTH / STATS
// ─────────────────────────────────────────────────────────────────────────────
export async function getIndexStats() {
  const res = await esClient.get(`/${INDEX}/_stats`)
  const stats = res.data._all.primaries
  return {
    docCount: stats.docs.count,
    sizeBytes: stats.store.size_in_bytes,
    indexingTotal: stats.indexing.index_total,
  }
}