import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Loader2, Pencil, Trash2 } from 'lucide-react';
import meetingService from '../services/meetingService';
import { useNotifications } from '../context/NotificationContext';
import { useLanguage } from '../context/LanguageContext';
import AppButton from '../shared/components/ui/Button/AppButton';
import AppInput from '../shared/components/ui/Input/AppInput';

const DepartmentManagerPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useNotifications();
  const { t } = useLanguage();

  const [departments, setDepartments] = useState([]);
  const [departmentName, setDepartmentName] = useState('');
  const [editingDepartmentId, setEditingDepartmentId] = useState(null);
  const [formError, setFormError] = useState('');
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [savingDepartment, setSavingDepartment] = useState(false);
  const [deletingDepartmentId, setDeletingDepartmentId] = useState(null);
  const formPanelRef = useRef(null);
  const inputRef = useRef(null);

  const getDepartmentTranslationKey = (departmentValue) =>
    departmentValue?.toUpperCase().trim().replace(/\s+/g, '_') || '';

  const translateDepartmentName = (departmentValue) => {
    const translationKey = getDepartmentTranslationKey(departmentValue);
    const translatedValue = t(translationKey);
    return translatedValue === translationKey ? departmentValue : translatedValue;
  };

  const resetForm = () => {
    setDepartmentName('');
    setEditingDepartmentId(null);
    setFormError('');
  };

  const loadDepartments = async () => {
    setLoadingDepartments(true);
    try {
      const departmentList = await meetingService.getDepartments();
      setDepartments(Array.isArray(departmentList) ? departmentList : []);
    } catch (error) {
      notify({
        type: 'error',
        title: 'Unable to load departments',
        message: error.response?.data?.message || 'Please refresh the page and try again.'
      });
    } finally {
      setLoadingDepartments(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleSubmit = async () => {
    const normalizedDepartmentName = departmentName.trim().replace(/\s{2,}/g, ' ');

    if (!normalizedDepartmentName) {
      setFormError('Department name is required.');
      return;
    }

    setSavingDepartment(true);
    setFormError('');

    try {
      if (editingDepartmentId) {
        const updatedDepartment = await meetingService.updateDepartment(editingDepartmentId, {
          name: normalizedDepartmentName
        });

        notify({
          type: 'success',
          title: 'Department updated',
          message: `${updatedDepartment.name} was updated successfully.`
        });
      } else {
        const createdDepartment = await meetingService.createDepartment({
          name: normalizedDepartmentName
        });

        notify({
          type: 'success',
          title: 'Department created',
          message: `${createdDepartment.name} is now available for meeting creation.`
        });
      }

      await loadDepartments();
      resetForm();
    } catch (error) {
      setFormError(error.response?.data?.message || 'Unable to save department.');
    } finally {
      setSavingDepartment(false);
    }
  };

  const handleEdit = (department) => {
    setEditingDepartmentId(department.id);
    setDepartmentName(department.name || '');
    setFormError('');

    requestAnimationFrame(() => {
      formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      inputRef.current?.focus();
      inputRef.current?.select?.();
    });
  };

  const handleDelete = async (department) => {
    const shouldDelete = window.confirm(`Delete department "${department.name}"?`);
    if (!shouldDelete) {
      return;
    }

    setDeletingDepartmentId(department.id);
    try {
      await meetingService.deleteDepartment(department.id);
      await loadDepartments();

      if (editingDepartmentId === department.id) {
        resetForm();
      }

      notify({
        type: 'success',
        title: 'Department deleted',
        message: `${department.name} was removed successfully.`
      });
    } catch (error) {
      notify({
        type: 'error',
        title: 'Unable to delete department',
        message: error.response?.data?.message || 'This department could not be deleted.'
      });
    } finally {
      setDeletingDepartmentId(null);
    }
  };

  return (
    <div className="create-meeting department-manager">
      <div className="create-meeting__header">
        <div className="create-meeting__header-left">
          <AppButton
            variant="none"
            onClick={() => navigate(`/meetings/create${location.search}`)}
            className="create-meeting__back-btn"
          >
            <ArrowLeft size={18} strokeWidth={3} />
          </AppButton>
          <div className="create-meeting__title-wrap">
            <h1 className="create-meeting__title">Department Manager</h1>
            <p className="create-meeting__eyebrow">Create, edit, and delete departments</p>
          </div>
        </div>
      </div>

      <div className="department-manager__layout">
        <div ref={formPanelRef} className="department-manager__panel">
          <div className="department-manager__panel-header">
            <h2 className="department-manager__panel-title">
              {editingDepartmentId ? 'Edit Department' : 'Create Department'}
            </h2>
            <p className="department-manager__panel-subtitle">
              Add a department for meeting creation or update an existing one.
            </p>
          </div>

          <div className="department-manager__table-wrap">
            <table className="department-manager__table department-manager__table--form">
              <thead>
                <tr>
                  <th scope="col">Department Name</th>
                  <th scope="col" className="department-manager__table-actions-head">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <AppInput
                      ref={inputRef}
                      value={departmentName}
                      onChange={(event) => {
                        setDepartmentName(event.target.value);
                        if (formError) {
                          setFormError('');
                        }
                      }}
                      placeholder="Enter department name"
                      className="department-manager__input"
                    />
                  </td>
                  <td className="department-manager__table-actions-cell">
                    <div className="department-manager__form-actions">
                      {(editingDepartmentId || departmentName) && (
                        <AppButton type="button" variant="ghost" onClick={resetForm}>
                          Cancel
                        </AppButton>
                      )}
                      <AppButton type="button" onClick={handleSubmit} disabled={savingDepartment}>
                        {savingDepartment
                          ? (editingDepartmentId ? 'Updating...' : 'Saving...')
                          : (editingDepartmentId ? 'Update' : 'Save')}
                      </AppButton>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {formError && <p className="department-manager__error">{formError}</p>}
        </div>

        <div className="department-manager__panel">
          <div className="department-manager__panel-header">
            <h2 className="department-manager__panel-title">Departments</h2>
            <p className="department-manager__panel-subtitle">
              {loadingDepartments ? 'Loading departments...' : `${departments.length} departments available`}
            </p>
          </div>

          {loadingDepartments ? (
            <div className="department-manager__empty">
              <Loader2 size={22} className="animate-spin" />
              <p className="department-manager__empty-text">Loading departments...</p>
            </div>
          ) : departments.length === 0 ? (
            <div className="department-manager__empty">
              <Building2 size={22} />
              <p className="department-manager__empty-text">No departments are available yet.</p>
            </div>
          ) : (
            <div className="department-manager__table-wrap">
              <table className="department-manager__table">
                <thead>
                  <tr>
                    <th scope="col">Department Name</th>
                    <th scope="col" className="department-manager__table-actions-head">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((department) => (
                    <tr
                      key={department.id || department.name}
                      className={editingDepartmentId === department.id ? 'department-manager__table-row--editing' : ''}
                    >
                      <td className="department-manager__table-name-cell">
                        <span className="department-manager__item-name">
                          {translateDepartmentName(department.name)}
                        </span>
                      </td>
                      <td className="department-manager__table-actions-cell">
                        <div className="department-manager__item-actions">
                          <AppButton
                            type="button"
                            variant="secondary"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              handleEdit(department);
                            }}
                            className="department-manager__action-btn"
                          >
                            <Pencil size={14} />
                            Edit
                          </AppButton>
                          <AppButton
                            type="button"
                            variant="danger"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              handleDelete(department);
                            }}
                            disabled={deletingDepartmentId === department.id}
                            className="department-manager__action-btn"
                          >
                            {deletingDepartmentId === department.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                            Delete
                          </AppButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DepartmentManagerPage;
