import { useState, useEffect, useCallback } from 'react'
import {
  getKPIStats,
  getTotalOrdersCount,
  getOrdersOverTime,
  getTopCategories,
  getOrderStatusDistribution,
  getTopProducts,
  getRevenueByPaymentMethod,
  getCustomerSpendingBuckets,
  getMultiStats,
  getTopCities,
  getWeeklyTrend,
} from '../services/elasticsearch'

export function useDashboardData(timeRange = 90) {
  const [data, setData] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const [
        kpi,
        totalOrders,
        ordersOverTime,
        categories,
        statusDistribution,
        topProducts,
        paymentMethods,
        spendingBuckets,
        multiStats,
        topCities,
        weeklyTrend,
      ] = await Promise.all([
        getKPIStats(),
        getTotalOrdersCount(),
        getOrdersOverTime(timeRange),
        getTopCategories(8),
        getOrderStatusDistribution(),
        getTopProducts(10),
        getRevenueByPaymentMethod(),
        getCustomerSpendingBuckets(),
        getMultiStats(),
        getTopCities(6),
        getWeeklyTrend(),
      ])

      setData({
        kpi,
        totalOrders,
        ordersOverTime,
        categories,
        statusDistribution,
        topProducts,
        paymentMethods,
        spendingBuckets,
        multiStats,
        topCities,
        weeklyTrend,
      })

    } catch (err) {
      console.error('Dashboard failed at some step:', err)

      // Better error extraction
      const message =
        err?.response?.data?.error ||
        err?.message ||
        'Dashboard failed to load'

      setError(message)
    } finally {
      setLoading(false)
    }

  }, [timeRange])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  return { data, loading, error, refetch: fetchAll }
}