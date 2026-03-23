import React, { useContext, useEffect, useState } from 'react';
import CreateBrandVoiceModal from '../BrandVoice/CreateBrandVoiceModal';
import CreateAiPersonaModal from '../CreateAiPersona/CreateAiPersonaModal';
import './blog-screen.scss';
import { Form, Select, Button, message, Modal, Alert } from 'antd';
import Icon from '@ant-design/icons/lib/components/Icon';
import { ReactComponent as DownIcon } from '../../assets/icons/Property 1=material-symbols_arrow-drop-down.svg';
import { GlobalContext } from '../../Context';
import { modelDropdown, languagesDropdown, plans } from '../../constant';
import { PlusOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

import axios from 'axios';
import { addUniqueIds } from '../../utils/CommonFunction';

const WritingStyle = () => {
  const {
    setCurrentScreen,
    brandVoice,
    parsona,
    setBrandVoice,
    setParsona,
    selectedBrandVoice,
    setSelectedBrandVoice,
    selectedBlogGuide,
    setSelectedBlogGuide,
    selectedModel,
    setSelectedModel,
    selectedLanguage,
    userModel,
    userLanguage,
    setSelectedLanguage,
    draftId,
    setVisited,
    currentScreen,
    categories,
    setCategories,
    planDetails,
    setPlanDetails,
    stepLoader,
    setStepLoader
  }: any = useContext(GlobalContext);
  const userId = localStorage.getItem('userId');
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [modalLoading, setModalLoading] = useState<boolean>(false);
  const [isBrandVoiceModalOpen, setIsBrandVoiceModalOpen] = useState(false);
  const [isParsonaModalOpen, setIsParsonaModalOpen] = useState(false);
  const [isBrandVoiceOpen, setIsBrandVoiceOpen] = useState(false);
  const [isPersonaOpen, setIsPersonaOpen] = useState(false);
  const [updateBrandVoice, setUpdateBrandVoice] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values: any) => {
    setStepLoader(true);
    const value = {
      uniqueIdentifier: localStorage.getItem('userId'),
      userId: localStorage.getItem('userId'),
      id: draftId,
      writingStyle: {
        brandVoice: selectedBrandVoice,
        aiPersona: selectedBlogGuide,
        model: selectedModel
      },
      language: selectedLanguage,
      visited: 5
    };

    try {
      const response = await axios.post(`${process.env.REACT_APP_SERVER_URL}/save-draft?userId=${localStorage.getItem('userId')}`, value, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      // Update outline if auto-generated
      if (response.data && response.data.result && response.data.result.outline) {
         let outlineData = response.data.result.outline;
         if (typeof outlineData === 'string') {
             try {
                outlineData = JSON.parse(outlineData);
             } catch(e) {
                 console.error("Error parsing outline in WritingStyle", e);
             }
         }
         // Set global context
         if (setCategories && outlineData) {
             setCategories(addUniqueIds(outlineData));
         }
      }

      setVisited(5);
      setCurrentScreen(5);
    } catch (error) {
      console.error(error);
      message.error('Failed to save draft');
    } finally {
      setStepLoader(false);
    }
  };

  const getBrandVoice = async () => {
    try {
      const data = await axios.get(`${process.env.REACT_APP_SERVER_URL}/brand-voice?userId=${userId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      setBrandVoice(data.data.map((item: any) => ({ value: item?.id, label: item?.name })));
    } catch (error: any) {
      console.log('err', error.message);
    }
  };
  const getAiPersona = async () => {
    try {
      const data = await axios.get(`${process.env.REACT_APP_SERVER_URL}/ai-persona?userId=${userId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      setParsona(data.data.map((item: any) => ({ value: item?.id, label: item?.name })));
    } catch (error: any) {
      console.log('err', error.message);
    }
  };

  const onChange = (value: string, name: string) => {
    switch (name) {
      case 'brandVoice':
        setSelectedBrandVoice(value);
        break;
      case 'parsona':
        setSelectedBlogGuide(value);
        break;
      case 'styleGuide':
        setSelectedModel(value);
        break;
      case 'language':
        setSelectedLanguage(value);
        break;
      default:
        break;
    }
  };

  const onSearch = (value: string) => { };

  useEffect(() => {
    const loadData = async () => {
      setLoadingData(true);
      try {
        await Promise.all([getBrandVoice(), getAiPersona()]);
        setSelectedLanguage(selectedLanguage ? selectedLanguage : userLanguage);
        setSelectedModel(selectedModel ? selectedModel : userModel);
      } finally {
        setLoadingData(false);
      }
    };
    loadData();
  }, [userLanguage, userModel, updateBrandVoice]);
  return (
    <div className='title-container'>
      <h1 className='title'>Writing Style</h1>
      <p>Choose the right brand voice, persona & style guide as defined under global settings</p>
      <Form
        data-testid='formwrite'
        layout={'vertical'}
        onFinish={onFinish}
        className='writing-style-form'
        fields={[
          {
            name: 'brandVoice',
            value: selectedBrandVoice
          },
          {
            name: 'parsona',
            value: selectedBlogGuide
          },
          {
            name: 'styleGuide',
            value: selectedModel
          },
          {
            name: 'language',
            value: selectedLanguage
          }
        ]}
      >
        <Form.Item label='Brand Voice' name='brandVoice'>
          <Select
            showSearch
            disabled={loadingData || modalLoading || stepLoader}
            placeholder='Select from different brand voice'
            optionFilterProp='label'
            onChange={(value) => {
              setVisited(currentScreen);
              onChange(value, 'brandVoice');
            }}
            onSearch={onSearch}
            suffixIcon={<Icon component={DownIcon} />}
            popupClassName='custom-select-dropdown'
            open={isBrandVoiceOpen}
            onDropdownVisibleChange={(open) => setIsBrandVoiceOpen(open)}
            // rootClassName='custom-select-dropdown'
            dropdownRender={menu => {
              // const brandVoiceOptions = Array.isArray(brandVoice) ? brandVoice : [];
              return (
                <>
                  {menu}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      padding: 8,
                      cursor: 'pointer',
                      borderTop: '1px solid #f0f0f0'
                    }}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => {
                      setIsBrandVoiceModalOpen(true);
                      setIsBrandVoiceOpen(false);
                    }}
                  >
                    <PlusOutlined style={{ marginRight: 8 }} />
                    Add Brand Voice
                  </div>
                </>
              );
            }}
            options={[
              { value: '', label: 'Select brand voice', disabled: false },
              ...(Array.isArray(brandVoice) ? brandVoice : [])
            ]}
          />
        </Form.Item>
        <Form.Item label='Blog Guideline' name='parsona'>
          <Select
            showSearch
            disabled={loadingData || modalLoading || stepLoader}
            placeholder='Select blog guideline'
            optionFilterProp='label'
            onChange={(value) => {
              setVisited(currentScreen);
              onChange(value, 'parsona');
            }}
            onSearch={onSearch}
            suffixIcon={<Icon component={DownIcon} />}
            popupClassName='custom-select-dropdown'
            open={isPersonaOpen}
            onDropdownVisibleChange={(open) => setIsPersonaOpen(open)}
            options={[
              { value: '', label: 'Select blog guideline', disabled: false },
              ...(Array.isArray(parsona) ? parsona : [])
            ]}
            dropdownRender={menu => {
              const parsonaOptions = Array.isArray(parsona) ? parsona : [];
              return (
                <>
                  {menu}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      padding: 8,
                      cursor: 'pointer',
                      borderTop: '1px solid #f0f0f0'
                    }}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => {
                      setIsParsonaModalOpen(true);
                      setIsPersonaOpen(false);
                    }}
                  >
                    <PlusOutlined style={{ marginRight: 8 }} />
                    Add Blog Guideline
                  </div>
                </>
              );
            }}
          />
        </Form.Item>
        <Form.Item label='LLM model' name='styleGuide' required rules={[{ required: true }]}>
          <Select
            showSearch
            disabled={loadingData || modalLoading || stepLoader}
            placeholder='Choose llm model'
            optionFilterProp='label'
            onChange={(value) => onChange(value, 'styleGuide')}
            onSearch={onSearch}
            suffixIcon={<Icon component={DownIcon} />}
            options={modelDropdown.map((model) => ({
              label: model.value,
              value: model.value,
              type: model.type,
              disabled: !plans[planDetails?.name || 'Free']?.includes(model.type)
            }))}
            optionRender={(option) => (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>{option.data.label}</span>
                {option.data.type && (
                  <span className='lang-plan-badge' data-type={option.data.type}>
                    {option.data.type}
                  </span>
                )}
              </div>
            )}
            defaultValue={userModel}
          />
        </Form.Item>
        <Form.Item label='Language' name='language' required rules={[{ required: true }]}>
          <Select
            showSearch
            disabled={loadingData || modalLoading || stepLoader}
            placeholder='Choose Language'
            optionFilterProp='label'
            onChange={(value) => {
              // if (visited > 4) {
              //   const confirmChange = window.confirm('Changing this will reset some data. Do you want to continue?');
              //   if (!confirmChange) {
              //     setSelectedLanguage((prevData: any) => prevData);
              //     return;
              //   }
              // }
              setVisited(currentScreen);
              onChange(value, 'language');
            }}
            onSearch={onSearch}
            suffixIcon={<Icon component={DownIcon} />}
            optionLabelProp='label'
            options={languagesDropdown.map((language) => ({
              label: language.value,
              value: language.value,
              type: language.type,
              disabled: !plans[planDetails?.name || 'Free']?.includes(language.type)
            }))}
            optionRender={(option) => (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>{option.data.label}</span>
                {option.data.type && (
                  <span className='lang-plan-badge' data-type={option.data.type}>
                    {option.data.type}
                  </span>
                )}
              </div>
            )}
          />
        </Form.Item>
        <div className='btn-wrapper'>
          <Form.Item className='next-btn'>
            <Button 
                type='primary' 
                htmlType='submit' 
                loading={stepLoader}
                disabled={loadingData || modalLoading || stepLoader}
            >
              next
            </Button>
          </Form.Item>
        </div>
      </Form>

      {/* Ant Design Modal for confirmation */}
      {isBrandVoiceModalOpen && (
        <CreateBrandVoiceModal
          visible={isBrandVoiceModalOpen}
          onCancel={() => setIsBrandVoiceModalOpen(false)}
          setAnalyse={() => { }}
          setLoader={setModalLoading}
          setBrandVoice={setBrandVoice}
          setUpdate={setUpdateBrandVoice}
          update={updateBrandVoice}
          setIsEditMode={() => { }}
          setEdit={() => { }}
          setFormData={() => { }}
        />
      )}

      <React.Fragment>
        {isParsonaModalOpen && (
          <CreateAiPersonaModal
            visible={isParsonaModalOpen}
            onCancel={() => setIsParsonaModalOpen(false)}
            setUpdate={setUpdateBrandVoice}
            update={updateBrandVoice}
            setLoader={setModalLoading}
          />
        )}
      </React.Fragment>
    </div>
  );
};

export default WritingStyle;
