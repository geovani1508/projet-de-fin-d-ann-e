// ==================== File Uploader Logic ====================
(() => {
  const fileInput = document.getElementById("fileInput");
  const folderInput = document.getElementById("folderInput");
  const uploadBtn = document.getElementById("uploadBtn");
  const resetBtn = document.getElementById("resetBtn");
  const fileListDiv = document.getElementById("fileList");
  const uploadedSection = document.getElementById("uploadedSection");
  const uploadedListDiv = document.getElementById("uploadedList");
  const dropZone = document.getElementById("dropZone");
  const progressBar = document.getElementById("progressBar");
  const statusDiv = document.getElementById("status");
  const errorDiv = document.getElementById("error");

  let files = [];
  let uploadedFiles = [];
  let droppedFiles = [];

  // Feature detection for drag and drop support
  function isDragDropSupported() {
    const div = document.createElement('div');
    const hasBasicSupport = ('draggable' in div) && ('ondrop' in div);

    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const isTouchOnly = ('ontouchstart' in window) && !window.matchMedia('(pointer: fine)').matches;

    return hasBasicSupport && !isMobile && !isTouchOnly;
  }

  if (isDragDropSupported()) {
    dropZone.style.display = 'block';
  }

  function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const size = parseFloat((bytes / Math.pow(k, i)).toFixed(decimals));
    return `${size} ${units[i]}`;
  }

  function updateUploadedList() {
    uploadedListDiv.innerHTML = "";
    if (uploadedFiles.length > 0) {
      uploadedSection.style.display = "block";
      const list = document.createElement("ul");
      uploadedFiles.forEach(f => {
        const li = document.createElement("li");
        const formattedBytes = formatBytes(f.size, 2);
        const name = f.webkitRelativePath || f.name;
        li.textContent = `${name} (${formattedBytes}) - ✓ Uploaded`;
        li.style.color = "#2d7a2d";
        list.appendChild(li);
      });
      uploadedListDiv.appendChild(list);
    } else {
      uploadedSection.style.display = "none";
    }
  }

  function updateFileList() {
    files = [...fileInput.files, ...folderInput.files, ...droppedFiles];
    fileListDiv.innerHTML = "";
    if (files.length > 0) {
      uploadBtn.disabled = false;
      resetBtn.style.display = "inline-block";
      const list = document.createElement("ul");
      files.forEach(f => {
        const li = document.createElement("li");
        const formattedBytes = formatBytes(f.size, 2);
        const name = f.webkitRelativePath || f.name;
        li.textContent = `${name} (${formattedBytes} bytes)`;
        list.appendChild(li);
      });
      fileListDiv.appendChild(list);
    } else {
      uploadBtn.disabled = true;
      resetBtn.style.display = "none";
    }
  }

  fileInput.addEventListener("change", updateFileList);
  folderInput.addEventListener("change", updateFileList);

  // Drag and drop
  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("drag-over");
  });

  dropZone.addEventListener("dragleave", (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
  });

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");

    const dt = e.dataTransfer;
    const allFiles = Array.from(dt.files);

    const validFiles = allFiles.filter(file => file.size > 0);

    if (allFiles.length > validFiles.length) {
      const filteredCount = allFiles.length - validFiles.length;
      statusDiv.textContent = `Note: ${filteredCount} folder(s) or empty file(s) were skipped. Only files can be drag/dropped.`;
      setTimeout(() => {
        if (statusDiv.textContent.includes("folder(s) or empty file(s) were skipped")) {
          statusDiv.textContent = "";
        }
      }, 8000);
    }

    droppedFiles = [...droppedFiles, ...validFiles];
    updateFileList();
  });

  document.addEventListener("dragover", (e) => {
    e.preventDefault();
  });

  document.addEventListener("drop", (e) => {
    e.preventDefault();
  });

  resetBtn.addEventListener("click", () => {
    fileInput.value = "";
    folderInput.value = "";

    files = [];
    droppedFiles = [];
    uploadedFiles = [];

    updateFileList();
    updateUploadedList();
  });

  uploadBtn.addEventListener("click", async () => {
    if (files.length === 0) return;

    uploadBtn.disabled = true;
    errorDiv.textContent = "";
    statusDiv.textContent = "";
    progressBar.style.display = "block";
    progressBar.value = 0;

    const filesToUpload = [...files];

    fileInput.value = "";
    folderInput.value = "";
    droppedFiles = [];
    files = [];

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];
      statusDiv.textContent = `Uploading ${file.webkitRelativePath || file.name} (${i + 1}/${filesToUpload.length})`;

      try {
        await uploadFile(file);
        uploadedFiles.push(file);
        updateUploadedList();
      } catch (err) {
        files = filesToUpload.slice(i);
        updateFileList();
        errorDiv.textContent = err.message;
        progressBar.style.display = "none";
        uploadBtn.disabled = false;
        return;
      }
    }

    updateFileList();
    statusDiv.textContent = "All files uploaded successfully.";
    progressBar.style.display = "none";
  });

  function uploadFile(file) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/upload_file");

      xhr.setRequestHeader("X-Client-Version", "1.0");
      xhr.setRequestHeader("X-Upload-Timestamp", new Date().toISOString());
      xhr.setRequestHeader("X-File-Size", file.size.toString());

      xhr.upload.onprogress = e => {
        if (e.lengthComputable) {
          progressBar.value = (e.loaded / e.total) * 100;
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          let msg;
          switch (xhr.status) {
            case 400: msg = "Malformed request (boundary or headers invalid)."; break;
            case 500: msg = "Target is probably out of disk space."; break;
            default: msg = `Upload failed with status ${xhr.status}.`; break;
          }
          reject(new Error(msg));
        }
      };

      xhr.onerror = () => reject(new Error("Connection error during upload."));

      const formData = new FormData();
      formData.append("file", file, file.webkitRelativePath || file.name);
      xhr.send(formData);
    });
  }
})();

