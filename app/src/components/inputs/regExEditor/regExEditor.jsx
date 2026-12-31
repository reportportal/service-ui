/*
 * Copyright 2019 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import React, { Component } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { getTextareaSelection, restoreEditorSelection } from 'common/utils/editorSelection';
import styles from './regExEditor.scss';

const cx = classNames.bind(styles);

export class RegExEditor extends Component {
  static propTypes = {
    options: PropTypes.object,
    value: PropTypes.string,
    error: PropTypes.string,
    touched: PropTypes.bool,
    readonly: PropTypes.bool,
    onChange: PropTypes.func,
    onBlur: PropTypes.func,
    placeholder: PropTypes.string,
  };

  static defaultProps = {
    options: {
      mode: 'regexp',
      lineWrapping: true,
    },
    value: '',
    error: '',
    touched: false,
    readonly: false,
    onChange: () => {},
    onBlur: () => {},
    placeholder: '',
  };

  constructor(props) {
    super(props);
    this.textareaNode = React.createRef();
    this.state = {
      value: props.value,
    };
  }

  componentDidMount() {
    // the textarea stays usable while the editor is loading and when it is not loaded
    import('./regExpCodeMirror').then(
      ({ CodeMirror }) => {
        this.CodeMirror = CodeMirror;
        this.initEditor();
      },
      () => {},
    );
  }

  componentWillUnmount() {
    this.isUnmounted = true;
  }

  initEditor = () => {
    // the text of an unfinished composition (IME) is not in the textarea yet
    if (!this.CodeMirror || this.isUnmounted || this.isComposing || this.isEditorReady) {
      return;
    }
    const { options, readonly } = this.props;
    const textarea = this.textareaNode.current;
    const selection = getTextareaSelection(textarea);
    // set first: the textarea loses the focus while the editor is being created
    this.isEditorReady = true;
    this.codeMirror = this.CodeMirror.fromTextArea(textarea, {
      ...options,
      readOnly: readonly,
    });
    this.codeMirror.on('change', this.onChangeHandler);
    this.codeMirror.on('blur', this.onBlurHandler);
    this.codeMirror.setValue(this.state.value);
    restoreEditorSelection(this.codeMirror, selection);
  };

  onTextareaChange = ({ target: { value } }) => {
    this.setState({ value });
    this.props.onChange(value);
  };

  onTextareaBlur = ({ target: { value } }) => {
    if (!this.isEditorReady) {
      this.props.onBlur(value);
    }
  };

  onCompositionStart = () => {
    this.isComposing = true;
  };

  onCompositionEnd = () => {
    this.isComposing = false;
    // after the change event of the composition
    setTimeout(this.initEditor);
  };

  onChangeHandler = (instance, changes) => {
    this.setState({
      value: instance.getValue(),
    });
    if (changes.origin !== 'setValue') {
      this.props.onChange(instance.getValue());
    }
  };

  onBlurHandler = (instance) => {
    this.props.onBlur(instance.getValue());
  };

  render() {
    const { error, touched, placeholder, readonly } = this.props;
    return (
      <div
        className={cx('code-editor', {
          error,
          touched,
        })}
      >
        <textarea
          ref={this.textareaNode}
          className={cx('plain-text')}
          defaultValue={this.state.value}
          autoComplete="off"
          placeholder={placeholder}
          readOnly={readonly}
          onChange={this.onTextareaChange}
          onBlur={this.onTextareaBlur}
          onCompositionStart={this.onCompositionStart}
          onCompositionEnd={this.onCompositionEnd}
        />
      </div>
    );
  }
}
