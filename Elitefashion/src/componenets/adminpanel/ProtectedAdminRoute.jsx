import React, { useContext, useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { ThemData } from '../../contex/Theme'
import { getAdmin } from '../../contex/Api'

const ProtectedAdminRoute = () => {
  const { adminDetail, setAdminDetail } = useContext(ThemData)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    let isMounted = true

    const checkAuth = async () => {
      try {
        const res = await getAdmin()
        const payload = res?.data?.isAuthenticated !== undefined ? res.data : res

        if (!isMounted) return

        if (payload?.isAuthenticated && payload?.data) {
          setAdminDetail(payload.data)
        } else {
          setAdminDetail(null)
        }
      } catch (error) {
        console.log(error)
        if (isMounted) setAdminDetail(null)
      } finally {
        if (isMounted) setIsChecking(false)
      }
    }

    checkAuth()

    return () => {
      isMounted = false
    }
  }, [setAdminDetail])

  if (isChecking) {
    return (
      <div className="flex justify-center items-center h-screen text-sm text-slate-500">
        Loading...
      </div>
    )
  }

  if (!adminDetail) {
    return <Navigate to="/admin_login" replace />
  }

  return <Outlet />
}

export default ProtectedAdminRoute