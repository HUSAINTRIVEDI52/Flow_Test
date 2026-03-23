import React, { useContext, useEffect, useState } from 'react';
import '../blog-screen.scss';
import { Form, Input, Modal, Select, message, Radio, Button, Tooltip, Skeleton, Spin } from 'antd';
import closeIcon from '../../../assets/icons/fontisto_close.svg';
import KeywordExplorerModal from '../Modal/KeywordExplorerModal';
import Icon from '@ant-design/icons/lib/components/Icon';
import { ReactComponent as RefreshIcon } from '../../../assets/icons/refresh.svg';
import Lottie from 'lottie-react';
import proBadgeAnimation from '../../../assets/animations/pro-badge.json';


import { ReactComponent as DownIcon } from '../../../assets/icons/Property 1=material-symbols_arrow-drop-down.svg';
import { ReactComponent as SprinkleIcon } from '../../../assets/icons/Sprinkle.svg';
import axios from 'axios';
import { InfoCircleOutlined } from '@ant-design/icons';
import { countryData } from '../../../countryConstant';
import { GlobalContext } from '../../../Context';
import { handleKeywordHandler, addUniqueIds } from '../../../utils/CommonFunction';
import { useNavigate } from 'react-router-dom';
import validateField from '../../../utils/ValidateInput';
import SecondaryKeyword from '../SecondaryKeyword';

import ConfirmResetModal from '../Modal/resetFieldModel';

function TitleScreen() {
  const {
    step1Data,
    setStep1Data,
    setCurrentScreen,
    usage,
    step3Data,
    setDraftId,
    draftId,
    setVisited,
    visited,
    setStep4Data,
    setStep2Data,
    setSelectedModel,
    setSelectedBlogGuide,
    setSelectedBrandVoice,
    setCategories,
    userModel,
    currentScreen,
    setStep3Data,
    planDetails,
    stepLoader,
    setStepLoader,
    categories
  }: any = useContext(GlobalContext);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  const [keywordExplorerLoader, setKeywordExplorerLoader] = useState<boolean>(false);
  const [generateTitleLoader, setGenerateTitleLoader] = useState<boolean>(false);
  const [nextBtnLoader, setNextBtnLoader] = useState<boolean>(false);
  const [keywordData, setKeywordData] = useState<any>();
  const [search, setSearch] = useState<string>('');
  const [titleOptions, setTitleOptions] = useState<any>([]);
  const navigate = useNavigate();
  const userId = localStorage.getItem('userId');
  // const [planDetails, setPlanDetails] = useState<any>([]);
  const [showNoTokenModal, setShowNoTokenModal] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true); // ✅ New state
  const [form] = Form.useForm();

  const locationData = countryData.map((country) => ({
    label: country.name,
    value: country.name,
    countryCode: country.countryCode
  }));

  const onChange = (value: string) => {
    if (visited > 1 || step1Data.primaryKeyword) {
      const confirmChange = window.confirm('Changing this will reset some data. Do you want to continue?');
      if (!confirmChange) {
        setStep1Data((prevData: any) => ({ ...prevData }));
        return;
      }
    }
    setStep1Data((prevData: any) => ({ ...prevData, selectedLocation: value }));
    setStep1Data((prevData: any) => ({
      ...prevData,
      primaryKeyword: ''
    }));
    setStep1Data((prevData: any) => ({
      ...prevData,
      title: ''
    }));

    setStep2Data({
      scrappedUrl: [],
      files: []
    });
    setStep3Data({
      ...step3Data,
      secondaryKeywords: []
    });

    setStep4Data({
      links: []
    });
    setSelectedBrandVoice([]);
    setSelectedBlogGuide([]);
    setSelectedModel(userModel);
    setCategories([]);
    setVisited(currentScreen);
  };
  const onSearch = (value: string) => { };

  // Filter `option.label` match the user type `input`
  // const filterOption = (input: string, option?: { label: string; value: string }) =>
  //   (option?.label ?? '').toLowerCase().includes(input.toLowerCase());
  const filterOption = (input: string, option?: { label: string; value: string; countryCode?: string }) =>
    (option?.label ?? '').toLowerCase().startsWith(input.toLowerCase()) ||
    (option?.countryCode ?? '').toLowerCase().startsWith(input.toLowerCase());

  //code for generating blog titles
  const generateSecondaryKeywords = async (keyword: string, skipIfNotEmpty: boolean = false) => {
    // Prevent auto-generation if skipIfNotEmpty is true and we already have keywords
    if (skipIfNotEmpty && step3Data.secondaryKeywords.length > 0) {
        return;
    }

    // Prevent auto-generation for Free plan if already generated
    if (planDetails?.name === 'Free' && step3Data.hasGeneratedSecondaryKeywords) {
        return;
    }

    let values = {
      keyword: keyword,
      country: step1Data.selectedLocation,
      type: 'secondary',
      draftId: draftId
    };

    try {
      const result: any = await axios.post(`${process.env.REACT_APP_SERVER_URL}/getKeywords`, values, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (result.status === 200) {
        const candidates = result?.data?.candidates || [];
        // Select top 3, filtering out the primary keyword itself
        const filteredCandidates = candidates.filter((item: any) => item.text.toLowerCase() !== keyword.toLowerCase());
        const top3 = filteredCandidates.slice(0, 3).map((item: any) => item.text);

        setStep3Data((prev: any) => ({
          ...prev,
          secondaryKeywords: top3,
          hasGeneratedSecondaryKeywords: true
        }));
      }
    } catch (error) {
      console.error('Error generating secondary keywords', error);
    }
  };

  const generateBlogTitle = async (keywordOverride?: string, skipSecondary: boolean = false) => {
    // Prevent auto-generation for Free plan if already generated
    if (planDetails?.name === 'Free' && step1Data.hasGeneratedTitle) {
        return;
    }

    setGenerateTitleLoader(true);
    setStepLoader(true);
    const keywordToUse = keywordOverride || step1Data.primaryKeyword;
    // check for empty values
    if (!step1Data.topic || !keywordToUse) {
      // Don't show error on auto-trigger (blur) if fields are empty, just return
      // message.error({ content: 'Please enter both topic and primary keyword', key: 'keyword error' });
      setGenerateTitleLoader(false);
      setStepLoader(false);
      return;
    }

    // Trigger secondary keyword generation
    if (!skipSecondary) {
        generateSecondaryKeywords(keywordToUse, true); // Added true to skip if already has manually selected keywords
    }

    let values = {
      topic: step1Data.topic,
      primaryKeyword: keywordToUse
    };
    try {
      const result = await axios.post(`${process.env.REACT_APP_SERVER_URL}/generatetitle`, values, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (result.status !== 200) {
        message.error(result?.data?.error);
      } else {
        const filteredTitles = result?.data?.title?.filter((title: any) => title !== ''); // Remove empty values
        setTitleOptions(filteredTitles);
        setStep1Data((prev: any) => ({ ...prev, hasGeneratedTitle: true }));
        // If a title was already selected, we clear it only if it's NOT in the new options
        // This ensures the user sees the "newness" of the generation
        setStep1Data((prev: any) => ({ ...prev, title: '' }));
      }
    } catch (error: any) {
      message.error(error?.response?.data?.error ? error?.response?.data?.error : error?.message);
    }
    setGenerateTitleLoader(false);
    setStepLoader(false);
  };

  //This code is for generating keywords
  const keywordHandler = async () => {
    setKeywordExplorerLoader(true);
    setStepLoader(true);
    let values = {
      keyword: search !== '' ? search : step1Data.topic,
      country: step1Data.selectedLocation,
      draftId: draftId // Ensure draftId is passed
    };
    
    // Trigger title generation as well
    if (step1Data.primaryKeyword) {
        generateBlogTitle();
    }
    
    const success = await handleKeywordHandler(values, setKeywordExplorerLoader, setKeywordData, setIsModalOpen, 'primary');
    
    if (success) {
        setStep1Data((prev: any) => ({ ...prev, hasGeneratedPrimaryKeywords: true }));
    }
    
    setKeywordExplorerLoader(false);
    setStepLoader(false);
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // Prevent the default Enter key behavior
    }
  };
  //This function is when user clicks next btn
  const onFinish = async (values: any) => {
    setNextBtnLoader(true);
    setStepLoader(true);
    
    // Determine next step based on plan
    const isFreePlan = planDetails?.name === 'Free';
    const nextStep = isFreePlan ? 4 : 2;

    // Changes start here: Trigger silent outline generation for Free plan only if it doesn't exist
    if (isFreePlan && categories.length === 0) {
      try {
        const headingsValue = {
          title: step1Data.title,
          primaryKeywords: step1Data.primaryKeyword,
          referenceUrls: [],
          referenceFiles: [],
          draftId: draftId,
          userId: localStorage.getItem('userId')
        };
        // Silently call generateBlogStructure (mapped to /headings)
        const outlineResponse = await axios.post(`${process.env.REACT_APP_SERVER_URL}/headings`, headingsValue, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`
          }
        });
        
        // Update context with the generated outline if available
        if (outlineResponse?.data?.text) {
             let outlineData = outlineResponse.data.text;
             if (typeof outlineData === 'string') {
                 try {
                     outlineData = JSON.parse(outlineData);
                 } catch (e) {
                     console.error("Error parsing outline response:", e);
                 }
             }
             if (outlineData) {
                 const categoriesWithIds = addUniqueIds(Array.isArray(outlineData) ? outlineData : [outlineData]);
                 setCategories(categoriesWithIds);
             }
        }

      } catch (error) {
        console.error("Error generating outline for free user:", error);
        // Optional: Decide if you want to block progression on error or just log it
      }
    }
    // Changes end here

    const value = {
      title: step1Data.title,
      uniqueIdentifier: localStorage.getItem('userId'),
      userId: localStorage.getItem('userId'),
      primaryKeywords: step1Data.primaryKeyword,
      secondaryKeywords: step3Data.secondaryKeywords,
      location: step1Data.selectedLocation,
      topic: step1Data.topic,
      id: draftId,
      visited: nextStep,
      // Persist generation flags
      hasGeneratedTitle: step1Data.hasGeneratedTitle,
      hasGeneratedPrimaryKeywords: step1Data.hasGeneratedPrimaryKeywords,
      hasGeneratedSecondaryKeywords: step3Data.hasGeneratedSecondaryKeywords
    };
    const data = await axios.post(`${process.env.REACT_APP_SERVER_URL}/save-draft?userId=${userId}`, value, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('accessToken')}`
      }
    });
    if (data?.data?.result?.id) {
      setDraftId(data.data.result.id);
    }
    
    // Update visited state if progressing forward
    if (currentScreen === visited) {
      setVisited(nextStep);
    } else if (isFreePlan && visited < 4) {
      // Ensure visited is at least 4 for free plan users
      setVisited(4);
    }

    setCurrentScreen(nextStep);
    setNextBtnLoader(false);
    setStepLoader(false);
  };
  
  useEffect(() => {
    // Only set modal state if ALL data is loaded AND it's not the initial load
    if (
      usage?.totalBlog !== undefined &&
      usage?.usedBlog !== undefined &&
      planDetails?.name !== undefined
    ) {
      const remainingBlogs = usage.totalBlog - usage.usedBlog;
      console.log('TitleScreen: Setting modal state', {
        totalBlog: usage.totalBlog,
        usedBlog: usage.usedBlog,
        remaining: remainingBlogs,
        isInitialLoad
      });
      
      // Mark initial load as complete
      if (isInitialLoad) {
        setIsInitialLoad(false);
      }
      
      setShowNoTokenModal(remainingBlogs === 0);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usage, planDetails]); // Don't include isInitialLoad in dependencies

  // ✅ Show skeleton while data is loading OR during initial load
  if (
    isInitialLoad ||
    !planDetails ||
    !planDetails.name ||
    !usage ||
    usage.totalBlog === undefined ||
    usage.usedBlog === undefined
  ) {
    console.log('TitleScreen: Showing skeleton loader', { 
      isInitialLoad,
      planDetails, 
      usage,
      hasPlanName: planDetails?.name,
      hasTotalBlog: usage?.totalBlog,
      hasUsedBlog: usage?.usedBlog
    });
    
    return (
      <div className='title-container'>
        {/* Header Section */}
        <div style={{ marginBottom: '32px' }}>
          <Skeleton
            active
            title={{ width: '50%', style: { height: '32px', marginBottom: '12px' } }}
            paragraph={{ rows: 1, width: ['70%'] }}
          />
        </div>

        {/* Form Fields */}
        <div className='input-groups'>
          {/* Topic Field */}
          <div className='topic-container' style={{ marginBottom: '24px' }}>
            <Skeleton.Input
              active
              size='small'
              style={{ width: '60px', height: '14px', marginBottom: '8px' }}
            />
            <Skeleton.Input active size='large' block style={{ height: '40px' }} />
          </div>

          {/* Target Location Field */}
          <div className='target-location-container' style={{ marginBottom: '24px' }}>
            <Skeleton.Input
              active
              size='small'
              style={{ width: '110px', height: '14px', marginBottom: '8px' }}
            />
            <Skeleton.Input active size='large' block style={{ height: '40px' }} />
          </div>

          {/* Primary Keyword Field with Button */}
          <div className='primary-keyword-container' style={{ marginBottom: '24px' }}>
            <Skeleton.Input
              active
              size='small'
              style={{ width: '120px', height: '14px', marginBottom: '8px' }}
            />
            <div style={{ display: 'flex', gap: '12px' }}>
              <Skeleton.Input active size='large' style={{ flex: 1, height: '40px' }} />
              <Skeleton.Button active size='large' style={{ width: '180px', height: '40px' }} />
            </div>
          </div>

          {/* Generate Title Field with Button */}
          <div className='generate-title-container' style={{ marginBottom: '24px' }}>
            <Skeleton.Input
              active
              size='small'
              style={{ width: '280px', height: '14px', marginBottom: '8px' }}
            />
            <div style={{ display: 'flex', gap: '12px' }}>
              <Skeleton.Input active size='large' style={{ flex: 1, height: '40px' }} />
              <Skeleton.Button active size='large' style={{ width: '180px', height: '40px' }} />
            </div>
          </div>

          {/* Secondary Keywords Field */}
          <div style={{ marginBottom: '24px' }}>
            <Skeleton.Input
              active
              size='small'
              style={{ width: '200px', height: '14px', marginBottom: '8px' }}
            />
            <div style={{ display: 'flex', gap: '12px' }}>
              <Skeleton.Input active size='large' style={{ flex: 1, height: '40px' }} />
              <Skeleton.Button active size='large' style={{ width: '180px', height: '40px' }} />
            </div>
          </div>
        </div>

        {/* Footer Button */}
        <div className='btn-wrapper' style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '32px' }}>
          <Skeleton.Button active size='large' style={{ width: '100px', height: '40px' }} />
        </div>
      </div>
    );
  }

  // ✅ DATA LOADED - Now we can safely check blog counts
  const remainingBlogs = usage.totalBlog - usage.usedBlog;
  console.log('TitleScreen: Rendering with data', {
    planDetails,
    usage,
    remainingBlogs,
    showModal: showNoTokenModal
  });

  return (
    <>
      {/* Show modal only when user has 0 tokens */}
      {showNoTokenModal && (
        <Modal
          centered
          className='keyword-model'
          open={true}
          onCancel={() => navigate('/my-blog')}
          footer={null}
          width={1000}
          closable={false}
          maskClosable={false}
          style={{
            maxWidth: '600px',
            padding: '20px',
            borderRadius: '8px',
            border: '1px solid #ccc',
            backgroundColor: '#fff'
          }}
        >
          <div
            style={{
              justifyContent: 'center',
              textAlign: 'center',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{ fontSize: '40px', color: '#ffcc00', marginBottom: '20px' }}>⚠️</div>
            <p style={{ fontSize: '20px', color: '#333', marginBottom: '20px' }}>
              You don't have a Blog Generation Token. Please purchase an add-on or upgrade your plan to proceed.
            </p>
            <Button
              type='primary'
              size='large'
              onClick={() => navigate('/my-blog')}
              style={{ width: '150px', margin: '0 auto' }}
            >
              My Blogs
            </Button>
          </div>
        </Modal>
      )}
      <div className='title-container'>
        <h1 className='title'>Tell us what topic are you targeting?</h1>
        <p>Define the topic to tailor your content for maximum impact</p>
        <Form
          form={form}
          layout={'vertical'}
          onFinish={onFinish}
          onKeyDown={handleKeyDown}
          fields={[
            {
              name: ['topic'],
              value: step1Data?.topic
            },
            {
              name: ['location'],
              value: step1Data?.selectedLocation
            },
            {
              name: 'primaryKeyword',
              value: step1Data?.primaryKeyword
            },
            {
              name: ['selectedTitle'],
              value: step1Data?.title
            }
          ]}
        >
          <div className='input-groups'>
            <div className='topic-container'>
              <Form.Item
                label='Topic'
                name='topic'
                required
                rules={[
                  {
                    required: true,

                    validator: validateField('topic', form, 'Topic')
                  }
                ]}
                tooltip={{
                  title: 'Topic will be the driving force for your blog, provide appropriate topic as per your need',
                  icon: <InfoCircleOutlined style={{ cursor: 'pointer' }} />
                }}
              >
                <Input
                  disabled={showNoTokenModal || nextBtnLoader || generateTitleLoader || keywordExplorerLoader || stepLoader}
                  placeholder='Example: AI in healthcare'
                  onChange={(e) => {
                    if (visited > 1 || step1Data.primaryKeyword) {
                      const confirmChange = window.confirm(
                        'Changing this will reset some data. Do you want to continue?'
                      );
                      if (!confirmChange) {
                        setStep1Data((prevData: any) => ({ ...prevData }));
                        return;
                      } // Stop if user cancels
                    }
                    setStep1Data((prevData: any) => ({
                      ...prevData,
                      topic: e.target.value
                    }));
                    setStep1Data((prevData: any) => ({
                      ...prevData,
                      primaryKeyword: ''
                    }));
                    setStep1Data((prevData: any) => ({
                      ...prevData,
                      title: ''
                    }));

                    setStep2Data({
                      scrappedUrl: [],
                      files: []
                    });

                    setStep3Data({
                      ...step3Data,
                      secondaryKeywords: []
                    });
                    setStep4Data({
                      links: []
                    });
                    setSelectedBrandVoice([]);
                    setSelectedBlogGuide([]);
                    setSelectedModel(userModel);
                    setCategories([]);
                    setVisited(currentScreen);
                  }}
                />
              </Form.Item>
            </div>
            <div className='target-location-container'>
              <Form.Item
                label=' Target Location'
                name='location'
                required
                rules={[
                  {
                    required: true,
                    validator: validateField('location', form, 'Location')
                  }
                ]}
                tooltip={{
                  title: 'Country selection would search keywords to selected territory.',
                  icon: <InfoCircleOutlined style={{ cursor: 'pointer' }} />
                }}
              >
                <Select
                  showSearch
                  disabled={showNoTokenModal || nextBtnLoader || generateTitleLoader || keywordExplorerLoader || stepLoader}
                  placeholder='Example: United States of America'
                  optionFilterProp='children'
                  onChange={onChange}
                  onSearch={onSearch}
                  filterOption={filterOption}
                  options={locationData}
                  suffixIcon={<Icon component={DownIcon} />}
                />
              </Form.Item>
            </div>
            <div className='primary-keyword-container'>
              <div className='primary-keyword-section'>
                <div className='input-keyword'>
                  <Form.Item
                    label='Primary keyword'
                    name='primaryKeyword'
                    rules={[
                      {
                        required: true,

                        validator: validateField('primaryKeyword', form, 'Primary Key word')
                      }
                    ]}
                    tooltip={{
                      title: 'This keyword would have 2-3% density in your final blog.',
                      icon: <InfoCircleOutlined style={{ cursor: 'pointer' }} />
                    }}
                    required
                  >
                    <Input
                      disabled={!step1Data.topic || !step1Data.selectedLocation || nextBtnLoader || generateTitleLoader || keywordExplorerLoader || stepLoader}
                      placeholder='Example: Generative AI in healthcare or AI in surgery etc'
                      value={step1Data.primaryKeyword}
                      onBlur={() => generateBlogTitle()}
                      onChange={(e: any) => {
                        if (visited > 1 || step1Data.title) {
                          const confirmChange = window.confirm(
                            'Changing this will reset some data. Do you want to continue?'
                          );
                          if (!confirmChange) {
                            setStep1Data((prevData: any) => ({ ...prevData }));
                            return;
                          } // Stop if user cancels
                        }
                        const value = e.target.value;

                        // Update form value
                        form.setFieldValue('primaryKeyword', value);

                        // Re-validate the field to clear any errors
                        form.validateFields(['primaryKeyword']);

                        // Update state
                        setStep1Data((prevData: any) => ({
                          ...prevData,
                          primaryKeyword: value
                        }));
                        // We do NOT clear title or secondary keywords on change to preserve "Regenerate" UI state
                        // and enforce strict usage limits (user sees stale data until they upgrade or reset)
                        
                        // setStep1Data((prevData: any) => ({
                        //   ...prevData,
                        //   title: ''
                        // }));
                        // setTitleOptions([]); 

                        setStep2Data({
                          scrappedUrl: [],
                          files: []
                        });
                        
                        // Do NOT clear secondary keywords
                        // setStep3Data({
                        //   ...step3Data,
                        //   secondaryKeywords: []
                        // });
                        setStep4Data({
                          links: []
                        });
                        setSelectedBrandVoice([]);
                        setSelectedBlogGuide([]);
                        setSelectedModel(userModel);
                        setCategories([]);
                        setVisited(currentScreen);
                      }}
                    />
                  </Form.Item>
                  <Tooltip
                    placement='left'
                    title={
                      !step1Data.topic || !step1Data.selectedLocation
                        ? 'Please fill in Topic and Target Location first'
                        : planDetails.name === 'Free' && step1Data?.hasGeneratedPrimaryKeywords
                        ? 'Re-generation is limited to 1 time per blog for Free plan'
                        : ''
                    }
                  >
                    <Button
                      disabled={
                        !step1Data.topic ||
                        !step1Data.selectedLocation ||
                        keywordExplorerLoader ||
                        generateTitleLoader ||
                        nextBtnLoader ||
                        (planDetails.name === 'Free' && step1Data?.hasGeneratedPrimaryKeywords)
                      }
                      loading={keywordExplorerLoader}
                      onClick={keywordHandler}
                      className={step1Data?.hasGeneratedPrimaryKeywords ? 're-generate-btn' : 'keyword-btn'}
                    >
                      {step1Data?.hasGeneratedPrimaryKeywords ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                          <Icon component={RefreshIcon} /> 
                          <span>Re-Generate</span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                          <Icon component={SprinkleIcon} style={{ fontSize: '16px' }} /> 
                          <span>Suggest with AI</span>
                        </div>
                      )}
                      
                      {planDetails.name === 'Free' && step1Data?.hasGeneratedPrimaryKeywords && (
                        <div style={{ display: 'flex', alignItems: 'center', width: '28px', height: '28px', flexShrink: 0 }}>
                          <Lottie 
                            animationData={proBadgeAnimation} 
                            loop={true}
                            style={{ width: '100%', height: '100%' }}
                          />
                        </div>
                      )}
                    </Button>
                  </Tooltip>
                </div>
              </div>
            </div>
            <div className='generate-title-container'>
              <div className='generate-title-section'>
                <div className='input-title'>
                  <Form.Item
                    name='selectedTitle'
                    rules={[
                      {
                        required: true,
                        validator: validateField('selectedTitle', form, 'Title')
                      }
                    ]}
                    label='Generate Your Blog Title (or Enter Manually)'
                    required
                  >
                    <Input
                      disabled={!step1Data.primaryKeyword || nextBtnLoader || generateTitleLoader || keywordExplorerLoader || stepLoader}
                      placeholder='Example: How Generative AI is helping Healthcare professionals up-skill their talent?'
                      onChange={(e: any) => {
                        if (visited > 1) {
                          const confirmChange = window.confirm(
                            'Changing this will reset some data. Do you want to continue?'
                          );
                          if (!confirmChange) {
                            setStep1Data((prevData: any) => ({ ...prevData }));
                            return;
                          } // Stop if user cancels
                        }
                        setStep1Data((prevData: any) => ({
                          ...prevData,
                          title: e.target.value
                        }));
                        setStep2Data({
                          scrappedUrl: [],
                          files: []
                        });

                        setStep4Data({
                          links: []
                        });
                        setSelectedBrandVoice([]);
                        setSelectedBlogGuide([]);
                        setSelectedModel(userModel);
                        setCategories([]);
                        setVisited(currentScreen);
                      }}
                    />
                  </Form.Item>
                </div>
                {(step1Data.topic && step1Data.primaryKeyword) && (
                  <div style={{ marginLeft: '12px' }}>
                    <Tooltip
                      placement='left'
                      title={
                        planDetails.name === 'Free' && step1Data.hasGeneratedTitle
                          ? 'Re-generation is limited to 1 time per blog for Free plan'
                          : ''
                      }
                    >
                      <Button
                        disabled={
                          !step1Data.topic ||
                          !step1Data.primaryKeyword ||
                          generateTitleLoader ||
                          keywordExplorerLoader ||
                          nextBtnLoader ||
                          (planDetails.name === 'Free' && step1Data.hasGeneratedTitle)
                        }
                        onClick={() => {
                          generateBlogTitle();
                        }}
                        className={step1Data.title ? 're-generate-btn' : 'keyword-btn'}
                      >
                        {step1Data.title ? (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                            <Icon component={RefreshIcon} />
                            <span>Re-Generate</span>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                            <Icon component={SprinkleIcon} style={{ fontSize: '16px' }} />
                            <span>Suggest Titles</span>
                          </div>
                        )}
                        {planDetails.name === 'Free' && step1Data?.hasGeneratedTitle && (
                          <div style={{ display: 'flex', alignItems: 'center', width: '28px', height: '28px', flexShrink: 0 }}>
                            <Lottie
                              animationData={proBadgeAnimation}
                              loop={true}
                              style={{ width: '100%', height: '100%' }}
                            />
                          </div>
                        )}
                      </Button>
                    </Tooltip>
                  </div>
                )}
              {generateTitleLoader && (
                <div style={{ textAlign: 'center', margin: '20px 0', width: '100%' }}>
                  <Spin tip='Generating Titles...' />
                </div>
              )}
              </div>
              {!generateTitleLoader && titleOptions?.length > 0 && (
                <Form.Item label='Choose a Title'>
                  <Radio.Group
                    className='choose-title-wrapper'
                    disabled={nextBtnLoader || generateTitleLoader || keywordExplorerLoader || stepLoader}
                    value={step1Data.title}
                    onChange={(e: any) => {
                      form.setFieldValue('selectedTitle', e.target.value);
                      form.validateFields(['selectedTitle']);
                      setStep1Data((prevData: any) => ({
                        ...prevData,
                        title: e.target.value
                      }));
                    }}
                  >
                    {titleOptions?.map((option: any) => (
                      <Form.Item key={option}>
                        <Radio.Button value={option}>{option}</Radio.Button>
                      </Form.Item>
                    ))}
                  </Radio.Group>
                </Form.Item>
              )}

            <SecondaryKeyword form={form} />
          </div>
          </div>
          <div className='btn-wrapper'>
            <Form.Item className='next-btn'>
              <Button type='primary' htmlType='submit' loading={nextBtnLoader} disabled={keywordExplorerLoader || generateTitleLoader || nextBtnLoader}>
                Next
              </Button>
            </Form.Item>
          </div>
        </Form>
      </div>

      <KeywordExplorerModal
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
        data={keywordData}
        search={search}
        setSearch={setSearch}
        onSearch={keywordHandler}
        location={step1Data.selectedLocation}
        onGenerateTitles={generateBlogTitle}
      />
      <Modal
        centered
        className='keyword-model'
        open={isResetModalOpen}
        onCancel={() => setIsResetModalOpen(false)}
        afterOpenChange={() => setSearch('')}
        footer={null}
        closeIcon={<img src={closeIcon} alt='closeIcon' onClick={() => setIsModalOpen(false)} className='img-cancle' />}
      >
        <ConfirmResetModal isResetModalOpen={isResetModalOpen} setIsResetModalOpen={setIsResetModalOpen} />
      </Modal>
    </>
  );
}

export default TitleScreen;
