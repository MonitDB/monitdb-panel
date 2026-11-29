import { WindowsOutlined } from '@ant-design/icons'
import { Empty, Select } from 'antd'
import { useRouter } from 'next/router'
import React, { useCallback, useEffect, useMemo, useState } from 'react'

import ExportButton from '~/components/export-button'
import { GenericTable } from '~/components/table/genericTable'

import useComponentContext from '../../../../../../services/state-manager/components'

// Eventos do Windows (System/Application) recolhidos pelo job "DBA - Load Windows Events"
// em cada instancia Windows; a query vive na SOLUTION.COMPONENT (LTWEV1), como a do Error log.
const COMPONENT_CODE = 'LTWEV1'

const LEVELS = [
  { value: 'all', label: 'All levels' },
  { value: 'errors', label: 'Critical and errors' },
  { value: 'warnings', label: 'Warnings' },
  { value: 'info', label: 'Information' },
]

const matchesLevel = (row, level) => {
  if (level === 'errors') return row.Level === 'Critical' || row.Level === 'Error'
  if (level === 'warnings') return row.Level === 'Warning'
  if (level === 'info') return row.Level === 'Information'
  return true
}

function WindowsEvents(properties) {
  const { currentServer } = properties
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])
  const [level, setLevel] = useState('all')
  const { executeQueryComponent } = useComponentContext()
  const router = useRouter()

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const result = await executeQueryComponent(
        COMPONENT_CODE,
        currentServer?.id || undefined,
        Number(router.query.lastMinutes ?? 60)
      )
      setData(Array.isArray(result) ? result : [])
      setLoading(false)
    } catch {
      setData([])
      setLoading(false)
    }
  }, [currentServer?.id, executeQueryComponent, router.query.lastMinutes])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const rows = useMemo(
    () => data.filter((row) => matchesLevel(row, level)),
    [data, level]
  )

  return (
    <div id="windows-events" className="mt-4">
      <div className="grid grid-cols-[26px_auto_1fr_auto_auto] gap-2 items-center my-8">
        <WindowsOutlined style={{ fontSize: 18, color: '#6b7280' }} />
        <h3 className="text-sm text-gray-dark font-bold">Windows events</h3>
        <span />
        <Select
          className="w-48"
          value={level}
          options={LEVELS}
          onChange={setLevel}
        />
        <div style={{ width: '200px' }}>
          <ExportButton data={rows} />
        </div>
      </div>

      {!loading && rows.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            data.length > 0
              ? 'No events of this level in the selected period.'
              : 'No Windows events in the selected period. On Linux servers there is no Event Viewer; on Windows the collector job "DBA - Load Windows Events" must be installed.'
          }
        />
      ) : (
        <GenericTable
          data={rows}
          loading={loading}
          maxLength={150}
          pagination={rows.length > 10}
        />
      )}
    </div>
  )
}

export default WindowsEvents
