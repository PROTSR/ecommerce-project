import React, { useContext, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ThemData } from '../../contex/Theme';
import { getAdmin } from '../../contex/Api';

const ProtectedAdminRoute = () => {

  const { adminDetail, loading, setAdminDetail, setLoading } = useContext(ThemData)
  useEffect(() => {
    async function checkAuth() {
      try {
        const adminData = await getAdmin()
        if (adminData.isAuthenticated) {
          setAdminDetail(adminData.data)
        }
      } catch (error) {
        setAdminDetail(null)
        console.log(error)
      } finally {
        setLoading(false)
      }
    }
    checkAuth()
  }, [adminDetail])
  if (loading) {
    return <div className="flex justify-center items-center h-screen">Loading...</div>;
  }
  console.log(adminDetail)
  if (!adminDetail) {
    return <Navigate to="/admin_login" replace />;
  }
  return <Outlet />;



};

export default ProtectedAdminRoute;