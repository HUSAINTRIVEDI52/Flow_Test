import React, { useState, useRef } from 'react';
import { Modal, Input, Collapse, Button, Upload, message, List, Tooltip } from 'antd';
import {
    PlusOutlined,
    DeleteOutlined,
    LinkOutlined,
    FileTextOutlined,
    UploadOutlined,
    GlobalOutlined
} from '@ant-design/icons';
import Icon from '@ant-design/icons';
import { ReactComponent as DeleteSvg } from '../../assets/icons/delete.svg';
import axios from 'axios';
import './brand-voice.scss'; // Assuming we can use the same scss or I'll add styles inline/new class

const { Panel } = Collapse;
const { TextArea } = Input;

interface CreateBrandVoiceModalProps {
    visible: boolean;
    onCancel: () => void;
    setAnalyse: (val: boolean) => void;
    setLoader: (val: boolean) => void;
    setBrandVoice: (val: any) => void;
    setUpdate: (val: any) => void;
    update: boolean;
    setIsEditMode: (val: boolean) => void;
    setEdit: (val: boolean) => void;
    setFormData: (val: any) => void;
}

const CreateBrandVoiceModal: React.FC<CreateBrandVoiceModalProps> = ({
    visible,
    onCancel,
    setAnalyse,
    setLoader,
    setBrandVoice,
    setUpdate,
    update,
    setIsEditMode,
    setEdit,
    setFormData
}) => {
    const [name, setName] = useState('');
    const [urlInput, setUrlInput] = useState('');
    const [textInput, setTextInput] = useState('');
    const [fileList, setFileList] = useState<any[]>([]); // For Upload component state

    // Storing added items
    const [addedUrls, setAddedUrls] = useState<string[]>([]);
    const [addedTexts, setAddedTexts] = useState<string[]>([]);
    const [addedFiles, setAddedFiles] = useState<File[]>([]);

    const userId = localStorage.getItem('userId');

    const handleAddUrl = () => {
        if (!urlInput.trim()) return;
        const urlPattern = /^(https?:\/\/)?([\w-]+(\.[\w-]+)+\/?)([/?#].*)?$/i;
        if (!urlPattern.test(urlInput)) {
            message.error('Please enter a valid URL');
            return;
        }
        setAddedUrls([...addedUrls, urlInput]);
        setUrlInput('');
    };

    const handleAddText = () => {
        if (!textInput.trim()) return;
        setAddedTexts([...addedTexts, textInput]);
        setTextInput('');
    };

    const handleAddFile = (file: File) => {
        setAddedFiles([...addedFiles, file]);
        setFileList([]); // Processed manually, so clear upload list
        return false; // Prevent auto upload
    };

    const removeUrl = (index: number) => {
        const newUrls = [...addedUrls];
        newUrls.splice(index, 1);
        setAddedUrls(newUrls);
    };

    const removeText = (index: number) => {
        const newTexts = [...addedTexts];
        newTexts.splice(index, 1);
        setAddedTexts(newTexts);
    };

    const removeFile = (index: number) => {
        const newFiles = [...addedFiles];
        newFiles.splice(index, 1);
        setAddedFiles(newFiles);
    };

    const [analysisResult, setAnalysisResult] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleAnalyse = async () => {
        if (!name.trim()) {
            message.error('Please input the name of the voice!');
            return;
        }
        if (addedUrls.length === 0 && addedTexts.length === 0 && addedFiles.length === 0) {
            message.error('User needs to provide at least one reference data');
            return;
        }

        try {
            setLoader(true);
            setIsLoading(true);
            // Prepare form data
            const formData = new FormData();
            formData.append('userId', userId || '');
            formData.append('name', name);

            // let inputType = '';
            // if (addedUrls.length > 0) inputType = 'link';
            // else if (addedTexts.length > 0) inputType = 'text';
            // else if (addedFiles.length > 0) inputType = 'file';

            // formData.append('inputType', inputType);

            // Logic matching BrandVoiceForm for inputType if needed, otherwise backend handles it.
            // BrandVoiceForm used the first input type found. Let's replicate or assume backend is robust.
            // Prioritizing based on what's added first or just sending 'link' if links exist, etc.

            let inputType = '';
            if (addedUrls.length > 0) inputType = 'link';
            else if (addedTexts.length > 0) inputType = 'text';
            else if (addedFiles.length > 0) inputType = 'file';
            formData.append('inputType', inputType);

            if (addedUrls.length > 0) formData.append('links', JSON.stringify(addedUrls));
            if (addedTexts.length > 0) formData.append('texts', JSON.stringify(addedTexts));
            if (addedFiles.length > 0) {
                addedFiles.forEach((file) => {
                    formData.append('file', file);
                });
            }

            const { data } = await axios.post(`${process.env.REACT_APP_SERVER_URL}/brand-voice-analyze`, formData, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
                    'Content-Type': 'multipart/form-data'
                }
            });

            setAnalysisResult(data);
            setLoader(false);
            setIsLoading(false);

        } catch (error: any) {
            console.error('Error:', error.message);
            message.error('Failed to analyse brand voice. Please try again.');
            setLoader(false);
            setIsLoading(false);
        }
    };

    const divRef = useRef<HTMLDivElement>(null);

    const handleSave = async () => {
        try {
            setLoader(true);
            setIsLoading(true);
            const contentToSave = divRef.current ? Array.from(divRef.current.querySelectorAll('li'))
                .map((li: any) => `- ${li.innerText.trim()}`)
                .join('\n') : (analysisResult?.analyzedVoice || '');

            let data = {
                content: contentToSave,
                userId,
                name: name
            };

            await axios.post(`${process.env.REACT_APP_SERVER_URL}/brand-voice`, data, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
                    'Content-Type': 'application/json' // data is JSON now, not formData
                }
            });

            setUpdate(!update);
            onCancel();
            setLoader(false);
            setIsLoading(false);
            // Reset state
            setAnalysisResult(null);
            setName('');
            setUrlInput('');
            setTextInput('');
            setAddedUrls([]);
            setAddedTexts([]);
            setAddedFiles([]);
            setFileList([]);

        } catch (error: any) {
            console.error('Error saving:', error);
            message.error('Failed to save brand voice.');
            setLoader(false);
            setIsLoading(false);
        }
    };


    const customPanelStyle = {
        background: '#ffffff',
        borderRadius: 8,
        marginBottom: 16,
        border: '1px solid #E2E4E8',
        overflow: 'hidden',
    };

    return (
        <Modal
            open={visible}
            onCancel={() => {
                if (isLoading) return;
                onCancel();
                setAnalysisResult(null); // Reset analysis result when modal is closed
                setName('');
                setUrlInput('');
                setTextInput('');
                setAddedUrls([]);
                setAddedTexts([]);
                setAddedFiles([]);
                setFileList([]);
            }}
            footer={null}
            width={1200}
            centered
            maskClosable={!isLoading}
            closable={!isLoading}
            keyboard={!isLoading}
            title={<span style={{ fontSize: '20px', fontWeight: 600 }}>{analysisResult ? 'Start editing your brand voice' : 'Create Brand Voice'}</span>}
            className="create-brand-voice-modal"
        >
            {!analysisResult ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', paddingTop: '16px', minHeight: '600px' }}>
                    {/* Name Input */}
                    <div>
                        <div style={{ marginBottom: '8px', fontWeight: 600, fontSize: '16px', color: '#1a1a1a' }}>Name of Voice <span style={{ color: 'red' }}>*</span></div>
                        <Input
                            placeholder="Example: Bloggrai Brand Voice"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            style={{ height: '44px', borderRadius: '8px' }}
                            disabled={isLoading}
                        />
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ marginBottom: '8px', fontWeight: 600, fontSize: '16px', color: '#1a1a1a' }}>Reference Content <span style={{ color: 'red' }}>*</span></div>
                        <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flex: 1 }}>
                            {/* Left: Collapse */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <Collapse
                                    accordion
                                    defaultActiveKey={['1']}
                                    expandIconPosition="end"
                                    ghost
                                    className="brand-voice-collapse"
                                >
                                    <Panel header="Web URLs" key="1" style={customPanelStyle}>
                                        <div style={{ color: '#666', marginBottom: '12px' }}>We'll scan website urls and analyze them</div>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <Input
                                                placeholder="https://example.com"
                                                value={urlInput}
                                                onChange={(e) => setUrlInput(e.target.value)}
                                                disabled={isLoading}
                                            />
                                            <Button
                                                onClick={handleAddUrl}
                                                icon={<PlusOutlined />}
                                                disabled={!urlInput.trim() || isLoading}
                                                type="primary"
                                                style={{
                                                    background: '#ff6600',
                                                    borderColor: '#ff6600',
                                                    color: '#fff',
                                                    opacity: (!urlInput.trim() || isLoading) ? 0.5 : 1,
                                                    borderRadius: '10px'
                                                }}
                                            >
                                                Add
                                            </Button>
                                        </div>
                                    </Panel>
                                    <Panel header="Text Snippet" key="2" style={customPanelStyle}>
                                        <div style={{ color: '#666', marginBottom: '12px' }}>Give us a detailed overview about your brand</div>
                                        <TextArea
                                            rows={4}
                                            placeholder="Write or paste text here"
                                            value={textInput}
                                            onChange={(e) => setTextInput(e.target.value)}
                                            style={{ marginBottom: '12px', resize: 'none' }}
                                            disabled={isLoading}
                                        />
                                        <Button
                                            onClick={handleAddText}
                                            icon={<PlusOutlined />}
                                            disabled={!textInput.trim() || isLoading}
                                            type="primary"
                                            style={{
                                                background: '#ff6600',
                                                borderColor: '#ff6600',
                                                color: '#fff',
                                                opacity: (!textInput.trim() || isLoading) ? 0.5 : 1,
                                                borderRadius: '10px'
                                            }}
                                        >
                                            Add
                                        </Button>
                                    </Panel>
                                    <Panel header="Upload Files" key="3" style={customPanelStyle}>
                                        <div style={{ color: '#666', marginBottom: '12px' }}>Upload pdf files that clearly show and reflect your brand</div>
                                        <Upload
                                            beforeUpload={handleAddFile}
                                            fileList={[]}
                                            maxCount={1}
                                            accept='.txt,.pdf,.doc,.docx'
                                            disabled={isLoading}
                                        >
                                            <Button icon={<UploadOutlined />} disabled={isLoading}>Click to Upload</Button>
                                        </Upload>
                                    </Panel>
                                </Collapse>
                            </div>

                            {/* Right: List of items */}
                            <div style={{ flex: 1, minWidth: 0, border: '1px solid #E2E4E8', borderRadius: '8px', padding: '16px', background: '#FAFAFA', height: '400px', overflowY: 'auto' }}>
                                {(addedUrls.length === 0 && addedTexts.length === 0 && addedFiles.length === 0) ? (
                                    <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                                        No items added yet
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {addedUrls.map((url, idx) => (
                                            <div key={`url-${idx}`} style={{ background: '#fff', padding: '8px 12px', borderRadius: '8px', border: '1px solid #E2E4E8', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <GlobalOutlined style={{ color: '#666' }} />
                                                <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '14px' }}>{url}</div>
                                                <Icon component={DeleteSvg} className='delete-icon' onClick={() => !isLoading && removeUrl(idx)} style={{ cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.5 : 1 }} />
                                            </div>
                                        ))}
                                        {addedTexts.map((text, idx) => (
                                            <div key={`text-${idx}`} style={{ background: '#fff', padding: '8px 12px', borderRadius: '8px', border: '1px solid #E2E4E8', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                                <FileTextOutlined style={{ color: '#666', marginTop: '8px' }} />
                                                <div style={{ flex: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: '14px', marginTop: '4px' }}>{text}</div>
                                                <Icon component={DeleteSvg} className='delete-icon' onClick={() => !isLoading && removeText(idx)} style={{ cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.5 : 1 }} />
                                            </div>
                                        ))}
                                        {addedFiles.map((file, idx) => (
                                            <div key={`file-${idx}`} style={{ background: '#fff', padding: '8px 12px', borderRadius: '8px', border: '1px solid #E2E4E8', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <LinkOutlined style={{ color: '#666' }} />
                                                <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '14px' }}>{file.name}</div>
                                                <Icon component={DeleteSvg} className='delete-icon' onClick={() => !isLoading && removeFile(idx)} style={{ cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.5 : 1 }} />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Footer Buttons */}
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                        <Button
                            onClick={() => {
                                onCancel();
                                setName('');
                                setUrlInput('');
                                setTextInput('');
                                setAddedUrls([]);
                                setAddedTexts([]);
                                setAddedFiles([]);
                                setFileList([]);
                            }}
                            className="cancel-btn"
                            disabled={isLoading}
                            style={{ height: '44px', width: '120px', fontWeight: 500 }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="primary"
                            onClick={handleAnalyse}
                            loading={isLoading}
                            disabled={!name.trim() || (addedUrls.length === 0 && addedTexts.length === 0 && addedFiles.length === 0) || isLoading}
                            style={{
                                background: '#ff6600',
                                borderColor: '#ff6600',
                                height: '44px',
                                width: '120px',
                                fontWeight: 500,
                                borderRadius: '10px',
                                opacity: ((!name.trim() || (addedUrls.length === 0 && addedTexts.length === 0 && addedFiles.length === 0)) || isLoading) ? 0.5 : 1
                            }}
                        >
                            Analyse
                        </Button>
                    </div>
                </div>
            ) : (
                // Analysis Result View
                <div style={{ paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '20px', minHeight: '600px' }}>
                    <div
                        ref={divRef}
                        contentEditable={!isLoading}
                        style={{
                            border: '1px solid #E2E4E8',
                            borderRadius: '8px',
                            padding: '16px',
                            flex: 1,
                            outline: 'none',
                            lineHeight: '1.6',
                            fontSize: '14px',
                            overflowY: 'auto',
                            opacity: isLoading ? 0.7 : 1
                        }}
                    >
                        <ul style={{ paddingLeft: '20px', margin: 0 }}>
                            {analysisResult?.analyzedVoice?.split(/\r?\n|^- /gm)
                                .filter((point: any) => point.trim() !== '' && point !== '-')
                                .map((point: any, index: any) => (
                                    <li key={index}>{point.trim()}</li>
                                ))
                            }
                        </ul>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                        <Button
                            onClick={() => {
                                setAnalysisResult(null); // Go back to input
                            }}
                            className="cancel-btn"
                            disabled={isLoading}
                            style={{ height: '44px', width: '120px', fontWeight: 500 }}
                        >
                            Back
                        </Button>
                        <Button
                            type="primary"
                            onClick={handleSave}
                            loading={isLoading}
                            style={{ background: '#ff6600', borderColor: '#ff6600', height: '44px', width: '120px', fontWeight: 500, borderRadius: '10px' }}
                        >
                            Save
                        </Button>
                    </div>
                </div>
            )}
        </Modal>
    );
};

export default CreateBrandVoiceModal;
