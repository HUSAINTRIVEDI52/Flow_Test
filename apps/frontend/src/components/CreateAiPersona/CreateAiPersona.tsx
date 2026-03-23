import React, { useEffect, useState } from 'react';
import { Button, Input } from 'antd';
import axios from 'axios';
const { TextArea } = Input;

const CreateAiPersona = ({
  setEdit,
  selectedData,
  setUpdate,
  update,
  setSelectedData,
  setEditBlogGuide,
  editBlogGuide,
  setLoader
}: any) => {
  const inputPlaceholder = `Example: Include HTML formatting for headings\nUse more numbered lists.\nAt least 1 subhead per 200 words\nAll statistics should be appropriately referenced with a link, year/period, and publisher.\nDo not include quotes.`;
  const userId = localStorage.getItem('userId');

  // Store initial values when editing an existing persona
  const [initialInputValue, setInitialInputValue] = useState('');
  const [initialInputContent, setInitialInputContent] = useState('');

  // Form fields
  const [inputValue, setInputValue] = useState('');
  const [inputContent, setInputContent] = useState('');

  // Error states
  const [inputValueError, setInputValueError] = useState(false);
  const [inputContentError, setInputContentError] = useState(false);

  // Disable button if no changes
  const [disableBtn, setDisableBtn] = useState(true);

  useEffect(() => {
    if (selectedData) {
      setInputValue(selectedData.name || '');
      setInputContent(selectedData.aiPersona || '');
      setInitialInputValue(selectedData.name || '');
      setInitialInputContent(selectedData.aiPersona || '');
    }
  }, [selectedData]);

  useEffect(() => {
    // Disable button if values are unchanged
    if (!inputContent.trim() || !inputValue.trim()) {
      setDisableBtn(true);
    } else {
      setDisableBtn(
        inputValue.trim() === initialInputValue.trim() && inputContent.trim() === initialInputContent.trim()
      );
    }
  }, [inputValue, inputContent, initialInputValue, initialInputContent]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    setInputValueError(!e.target.value.trim());
  };

  const handleEditorChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputContent(e.target.value);
    setInputContentError(!e.target.value.trim());
  };

  const validateForm = () => {
    let isValid = true;
    if (!inputValue.trim()) {
      setInputValueError(true);
      isValid = false;
    }
    if (!inputContent.trim()) {
      setInputContentError(true);
      isValid = false;
    }
    return isValid;
  };

  const handleCancel = () => {
    setEdit(false);
    setSelectedData(null);
  };

  const storePersona = async () => {
    if (!validateForm()) return;

    try {
      if (setLoader) setLoader(true);
      const body = {
        name: inputValue.trim(),
        content: inputContent.trim(),
        ...(selectedData && { id: selectedData.id }) // Include ID if updating
      };

      const url = `${process.env.REACT_APP_SERVER_URL}/ai-persona?userId=${userId}`;
      const method = selectedData ? axios.put : axios.post;

      await method(url, body, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      setUpdate(!update);
      setEdit(false);
      setSelectedData(null);
    } catch (error: any) {
      console.error('Error saving persona:', error.message);
      alert('Something went wrong. Please try again.');
    } finally {
      if (setLoader) setLoader(false);
    }
  };

  return (
    <div className='create-content-editor-wrapper'>
      <div className='blog-guide-wrapper'>
        <div className='blog-guide-title'>
          <label>Blog guideline title </label>
          <span className='required'>*</span>
          <Input placeholder='Enter your title here' value={inputValue} onChange={handleInputChange} />
          {inputValueError && <span style={{ color: '#ff4d4f', fontSize: '16px' }}>** Title is required.</span>}
        </div>
      </div>
      <div className='blog-guide-content'>
        <label>Blog guideline description </label>
        <span className='required'>*</span>
        <TextArea
          rows={5}
          name='guide'
          placeholder={inputPlaceholder}
          value={inputContent}
          onChange={handleEditorChange}
          className='blog-guide-content'
          required
        />
        {inputContentError && <span style={{ color: '#ff4d4f', fontSize: '16px' }}>** Content is required.</span>}
      </div>
      <div className='btn-wrapper'>
        <Button onClick={storePersona} disabled={disableBtn}>
          Save
        </Button>
        <Button onClick={handleCancel} className='light-btn'>
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default CreateAiPersona;
