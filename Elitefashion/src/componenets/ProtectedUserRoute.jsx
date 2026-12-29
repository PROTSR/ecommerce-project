import React, { useContext, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getUser } from '../contex/Api'
import { ThemData } from '../contex/Theme'



const ProtectedUserRoute = () => {
    const { userDetail, setUserDetail } = useContext(ThemData)
    const location = useLocation()

    const [isChecking, setIsChecking] = useState(true)

    useEffect(() => {
        let isMounted = true

        const checkUserAuth = async () => {
            try {
                const res = await getUser()
                const payload = res?.data?.isAuthenticated !== undefined ? res.data : res

                if (!isMounted) return

                if (payload?.isAuthenticated && payload?.data) {
                    setUserDetail(payload.data)
                } else {
                    setUserDetail(null)
                }
            } catch (error) {
                console.log(error)
                if (isMounted) setUserDetail(null)
            } finally {
                if (isMounted) setIsChecking(false)
            }
        }

        checkUserAuth()

        return () => {
            isMounted = false
        }
    }, [setUserDetail])

    if (isChecking) {
        return (
            <div className="flex justify-center items-center h-screen text-sm text-zinc-500">
                Loading...
            </div>
        )
    }

    if (!userDetail) {
        return <Navigate to="/login" state={{ from: location }} replace />
    }

    return <Outlet />
}

export default ProtectedUserRoute