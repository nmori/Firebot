"use strict";
(function() {

    angular
        .module("firebotApp")
        .factory("modalFactory", function(
            $rootScope,
            modalService,
            backendCommunicator,
            logger
        ) {
            const service = {};

            backendCommunicator.on("showViewerCard", (userId) => {
                modalService.showModal({
                    component: "viewerDetailsModal",
                    backdrop: true,
                    resolveObj: {
                        userId: () => userId
                    },
                    closeCallback: () => {},
                    dismissCallback: () => {}
                });
            });

            backendCommunicator.onAsync("openGetInputModal", (data) => {
                return new Promise((resolve) => {
                    service.openGetInputModal({
                        ...data.config,
                        validationFn: async (value) => {
                            if (value != null) {
                                if (data.validation == null) {
                                    return true;
                                }

                                if (data.validation.required) {
                                    if (value == null || value === "") {
                                        return false;
                                    }
                                }
                            }
                            return true;
                        }
                    }, resolve, () => resolve(null));
                });
            });

            service.showSetupWizard = function(allowExit = false) {
                modalService.showModal({
                    component: "setupWizardModal",
                    keyboard: allowExit ? true : false,
                    backdrop: allowExit ? true : "static",
                    closeCallback: () => {}
                });
            };

            service.openGetInputModal = function(options, callback, dismissCallback) {
                modalService.showModal({
                    component: "inputModal",
                    size: "sm",
                    resolveObj: {
                        model: () => options.model,
                        inputType: () => options.inputType,
                        label: () => options.label,
                        inputPlaceholder: () => options.inputPlaceholder,
                        saveText: () => options.saveText,
                        useTextArea: () => options.useTextArea,
                        descriptionText: () => options.descriptionText,
                        validationFn: () => options.validationFn,
                        validationText: () => options.validationText,
                        trigger: () => options.trigger,
                        triggerMeta: () => options.triggerMeta
                    },
                    closeCallback: (resp) => {
                        callback(resp.model);
                    },
                    dismissCallback
                });
            };

            service.openDateModal = function(options, callback) {
                modalService.showModal({
                    component: "dateModal",
                    size: "sm",
                    resolveObj: {
                        model: () => options.model,
                        label: () => options.label,
                        inputPlaceholder: () => options.inputPlaceholder,
                        saveText: () => options.saveText
                    },
                    closeCallback: (resp) => {
                        callback(resp.model);
                    }
                });
            };

            service.openSelectModal = function(options, callback) {
                modalService.showModal({
                    component: "selectModal",
                    size: "sm",
                    resolveObj: {
                        model: () => options.model,
                        options: () => options.options,
                        label: () => options.label,
                        selectPlaceholder: () => options.selectPlaceholder,
                        saveText: () => options.saveText,
                        validationText: () => options.validationText
                    },
                    closeCallback: async (resp) => {
                        callback(resp.model);
                    }
                });
            };

            service.openEditOverlayResolutionModal = function(callback) {
                modalService.showModal({
                    component: "editOverlayResolutionModal",
                    size: "sm",
                    resolveObj: {},
                    closeCallback: (newResolution) => {
                        callback(newResolution);
                    }
                });
            };

            service.openViewerSearchModal = function(options, callback) {
                modalService.showModal({
                    component: "viewerSearchModal",
                    breadcrumbName: "視聴者検索",
                    size: "sm",
                    backdrop: true,
                    resolveObj: {
                        model: () => options.model,
                        label: () => options.label,
                        description: () => options.description,
                        saveText: () => options.saveText,
                        validationFn: () => options.validationFn,
                        validationText: () => options.validationText
                    },
                    closeCallback: (resp) => {
                        callback(resp.model);
                    }
                });
            };

            service.showOverlayInfoModal = function(instanceName) {
                const overlayInfoModalContext = {
                    component: "overlayInfoModal",
                    resolveObj: {
                        instanceName: () => {
                            return instanceName;
                        }
                    }
                };
                modalService.showModal(overlayInfoModalContext);
            };

            service.showOverlayEventsModal = function() {
                const overlayEventsModalContext = {
                    templateUrl: "overlayEventsModal.html",
                    // This is the controller to be used for the modal.
                    controllerFunc: (
                        $scope,
                        $rootScope,
                        $uibModalInstance,
                        settingsService
                    ) => {
                        $scope.textSettings = settingsService.getSetting("EventSettings");

                        $scope.save = function() {
                            settingsService.saveSetting("EventsSettings", $scope.textSettings);
                            $uibModalInstance.dismiss();
                        };

                        $scope.dismiss = function() {
                            $uibModalInstance.dismiss("cancel");
                        };
                    }
                };
                modalService.showModal(overlayEventsModalContext);
            };

            service.showUpdatedModal = function() {
                const justUpdatedModalContext = {
                    templateUrl: "updatedModal.html",
                    // This is the controller to be used for the modal.
                    controllerFunc: ($scope, $uibModalInstance) => {
                        const appVersion = firebotAppDetails.version;

                        $scope.appVersion = `v${appVersion}`;

                        $scope.dismiss = function() {
                            $uibModalInstance.dismiss("cancel");
                        };
                    },
                    size: "sm"
                };
                modalService.showModal(justUpdatedModalContext);
            };

            let previousInfoMessage = "";
            let infoModalOpen = false;
            service.showInfoModal = function(infoMessage) {
                if (infoModalOpen && previousInfoMessage === infoMessage) {
                    return;
                }
                previousInfoMessage = infoMessage;

                $rootScope.showSpinner = false;
                const infoModalContext = {
                    templateUrl: "infoModal.html",
                    // This is the controller to be used for the modal.
                    controllerFunc: ($scope, $uibModalInstance, message) => {
                        $scope.message = message;

                        $scope.close = function() {
                            $uibModalInstance.close();
                        };
                    },
                    resolveObj: {
                        message: () => {
                            return infoMessage;
                        }
                    },
                    closeCallback: () => {
                        infoModalOpen = false;
                    }
                };

                infoModalOpen = true;
                modalService.showModal(infoModalContext);

                // Log info to file.
                logger.info(infoMessage);
            };

            backendCommunicator.on("info", (infoMessage) => {
                service.showInfoModal(infoMessage);
            });

            let previousErrorMessage = "";
            let errorModalOpen = false;
            service.showErrorModal = function(errorMessage) {
                if (errorModalOpen && previousErrorMessage === errorMessage) {
                    return;
                } else if (errorModalOpen) {
                    return;
                }
                previousErrorMessage = errorMessage;

                $rootScope.showSpinner = false;
                const errorModalContext = {
                    templateUrl: "errorModal.html",
                    // This is the controller to be used for the modal.
                    controllerFunc: ($scope, $uibModalInstance, message) => {
                        $scope.message = message;

                        $scope.close = function() {
                            $uibModalInstance.close();
                        };

                        $scope.dismiss = function() {
                            $uibModalInstance.dismiss("cancel");
                        };
                    },
                    resolveObj: {
                        message: () => {
                            return errorMessage;
                        }
                    },
                    closeCallback: () => {
                        errorModalOpen = false;
                    }
                };

                errorModalOpen = true;
                modalService.showModal(errorModalContext);

                // Log error to file.
                logger.warn(errorMessage);
            };

            backendCommunicator.on("error", (errorMessage) => {
                service.showErrorModal(errorMessage);
            });

            service.showErrorDetailModal = function(title, details, modalSize = "sm") {
                modalService.showModal({
                    component: "errorDetailModal",
                    size: modalSize,
                    resolveObj: {
                        title: () => title,
                        details: () => details
                    }
                });
            };

            service.showDownloadModal = function() {
                const downloadModalContext = {
                    templateUrl: "downloadModal.html",
                    keyboard: false,
                    backdrop: "static",
                    size: "sm",
                    // This is the controller to be used for the modal.
                    controllerFunc: (
                        $scope,
                        $uibModalInstance,
                        $timeout,
                        updatesService
                    ) => {
                        $scope.downloadHasError = false;
                        $scope.errorMessage = "";

                        $scope.downloadComplete = false;

                        // Update downloaded listener
                        backendCommunicator.on("updates:update-downloaded", () => {
                            // the autoupdater has downloaded the update
                            $scope.downloadComplete = true;
                        });

                        // 更新ファイルの取得に失敗した場合は、タイムアウトを待たずにすぐ知らせる
                        backendCommunicator.on("updates:update-error", (message) => {
                            if ($scope.downloadComplete) {
                                return;
                            }
                            $scope.downloadHasError = true;
                            $scope.errorMessage =
                                `更新のダウンロードに失敗しました。時間をおいて再度お試しいただくか、リリースページから手動でインストールしてください。${message ? `（${message}）` : ""}`;
                        });

                        // Install update listener
                        backendCommunicator.on("updates:installing-update", () => {
                            // the autoupdater is installing the update
                            $scope.downloadComplete = true;
                            $scope.installing = true;
                        });

                        // Start timer for if the download seems to take longer than normal,
                        // we want to allow user to close modal.
                        // Currently set to a minute and a half
                        $timeout(() => {
                            if (!$scope.downloadComplete) {
                                $scope.downloadHasError = true;
                                $scope.errorMessage =
                                    "ダウンロードに通常より時間がかかっています。エラーが発生した可能性があります。このままお待ちいただくか、この画面を閉じて後でもう一度お試しください。";
                            }
                        }, 5 * 60 * 1000);

                        $scope.installUpdate = function() {
                            updatesService.installUpdate();
                        };

                        $scope.dismiss = function() {
                            $uibModalInstance.dismiss("cancel");
                        };
                    }
                };
                modalService.showModal(downloadModalContext);
            };

            service.showConfirmationModal = function(confirmModalRequest) {
                return new Promise((resolve) => {
                    const deleteBoardModalContext = {
                        templateUrl: "./templates/misc-modals/confirmationModal.html",
                        resolveObj: {
                            title: () => {
                                return confirmModalRequest.title;
                            },
                            question: () => {
                                return confirmModalRequest.question;
                            },
                            tip: () => {
                                return confirmModalRequest.tip;
                            },
                            cancelLabel: () => {
                                return confirmModalRequest.cancelLabel;
                            },
                            cancelBtnType: () => {
                                return confirmModalRequest.cancelBtnType;
                            },
                            confirmLabel: () => {
                                return confirmModalRequest.confirmLabel;
                            },
                            confirmBtnType: () => {
                                return confirmModalRequest.confirmBtnType;
                            }
                        },
                        controllerFunc: (
                            $scope,
                            $uibModalInstance,
                            title,
                            question,
                            cancelLabel,
                            cancelBtnType,
                            confirmLabel,
                            confirmBtnType,
                            tip
                        ) => {
                            $scope.title = title;
                            $scope.question = question;
                            $scope.cancelLabel = cancelLabel;
                            $scope.cancelBtnType = cancelBtnType;
                            $scope.confirmLabel = confirmLabel;
                            $scope.confirmBtnType = confirmBtnType;
                            $scope.tip = tip;

                            $scope.confirmed = false;
                            $scope.confirm = function() {
                                $scope.confirmed = true;
                                $uibModalInstance.close();
                            };

                            $scope.dismiss = function() {
                                $uibModalInstance.close();
                                resolve(false);
                            };

                            $scope.$on("modal.closing", function() {
                                resolve($scope.confirmed);
                            });
                        },
                        size: "sm"
                    };
                    modalService.showModal(deleteBoardModalContext);
                });
            };

            service.openGetIdEntryModal = function(options, callback) {
                modalService.showModal({
                    component: "idEntryModal",
                    size: "sm",
                    resolveObj: {
                        model: () => options.model,
                        label: () => options.label,
                        inputPlaceholder: () => options.inputPlaceholder,
                        saveText: () => options.saveText,
                        steps: () => options.steps,
                        idLabel: () => options.idLabel
                    },
                    closeCallback: (resp) => {
                        callback(resp.model);
                    }
                });
            };

            backendCommunicator.on("requestIntegrationAccountId", (data) => {
                service.openGetIdEntryModal({
                    label: `${data.integrationName} の${data.label ? data.label : "ID"}を入力`,
                    saveText: "保存",
                    inputPlaceholder: `${data.label ? data.label : "ID"}を入力`,
                    idLabel: data.label,
                    steps: data.steps
                }, (model) => {
                    backendCommunicator.send("enteredIntegrationAccountId", {
                        integrationId: data.integrationId,
                        accountId: model
                    });
                });
            });

            service.showEditEffectModal = function(
                effect,
                index,
                triggerType,
                closeCallback,
                triggerMeta,
                isNew
            ) {
                const showEditEffectContext = {
                    templateUrl: "editEffectModal.html",
                    keyboard: false,
                    backdrop: "static",
                    windowClass: "effect-edit-modal",
                    controllerFunc: async function (
                        $scope,
                        $rootScope,
                        $uibModalInstance,
                        ngToast,
                        utilityService,
                        effectHelperService,
                        backendCommunicator,
                        logger,
                        modalId,
                        effect,
                        index,
                        triggerType,
                        triggerMeta,
                        objectCopyHelper,
                        settingsService,
                        $q,
                        $injector
                    ) {
                        $scope.effect = JSON.parse(angular.toJson(effect));
                        $scope.triggerType = triggerType;
                        $scope.triggerMeta = triggerMeta;
                        $scope.modalId = modalId;

                        $scope.isAddMode = isNew;
                        $scope.effectDefinition = await effectHelperService.getEffectDefinition($scope.effect.type);

                        $scope.getOverflowMenu = () => {
                            return [
                                {
                                    html: `<a href ><i class="fal fa-tag" style="margin-right: 10px; aria-hidden="true""></i> ${$scope.getLabelButtonTextForLabel($scope.effect.effectLabel)}</a>`,
                                    click: function () {
                                        $scope.editLabel();
                                    }
                                },
                                {
                                    html: `<a href ><span class="iconify" data-icon="mdi:content-copy" style="margin-right: 10px;" aria-hidden="true"></span> コピー</a>`,
                                    click: function () {
                                        $scope.copy();
                                    }
                                },
                                {
                                    html: `<a href ><span class="iconify" data-icon="mdi:content-paste" style="margin-right: 10px;" aria-hidden="true"></span> 貼り付け</a>`,
                                    enabled: $scope.hasCopiedEffect(),
                                    click: function () {
                                        $scope.paste();
                                    }
                                },
                                {
                                    html: `<a href style="color: #fb7373;"><i class="fal fa-trash-alt" style="margin-right: 10px;" aria-hidden="true"></i> 削除</a>`,
                                    click: function () {
                                        $scope.delete();
                                    }
                                },
                                {
                                    hasTopDivider: true,
                                    text: "詳細設定...",
                                    children: [
                                        {
                                            html: `<a href role="menuitem"><i class="fal fa-fingerprint mr-4"></i> 演出 ID をコピー</a>`,
                                            click: function () {
                                                $rootScope.copyTextToClipboard($scope.effect.id);
                                                ngToast.create({
                                                    className: "success",
                                                    content: `${$scope.effect.id} をクリップボードにコピーしました。`
                                                });
                                            }
                                        },
                                        {
                                            text: "演出 JSON をコピー",
                                            html: `<a href role="menuitem"><i class="fal fa-brackets-curly mr-4"></i> 演出 JSON をコピー  ></a>`,
                                            children: [
                                                {
                                                    text: "カスタムスクリプト用",
                                                    click: () => {
                                                        $rootScope.copyTextToClipboard(angular.toJson($scope.effect));

                                                        ngToast.create({
                                                            className: 'success',
                                                            content: '演出の JSON をクリップボードにコピーしました。'
                                                        });
                                                    }
                                                },
                                                {
                                                    text: "$runEffect[] 用",
                                                    click: () => {
                                                        $rootScope.copyTextToClipboard(
                                                            `$runEffect[\`\`${angular.toJson($scope.effect)}\`\`]`
                                                        );

                                                        ngToast.create({
                                                            className: 'success',
                                                            content: '演出の JSON を含む $runEffect をクリップボードにコピーしました。'
                                                        });
                                                    }
                                                }
                                            ]
                                        }
                                    ]
                                }
                            ];
                        };

                        async function effectTypeUpdated() {
                            $scope.effectDefinition = await effectHelperService.getEffectDefinition(
                                $scope.effect.type
                            );
                            utilityService.updateNameForSlidingModal(
                                $scope.effectDefinition.definition.name,
                                modalId
                            );
                        }

                        // 非推奨演出の変換など、演出オプション側から
                        // 演出そのものを差し替えるためのフック
                        $scope.$on("effectOptions.replaceEffect", async function(event, newEffect) {
                            if (newEffect == null || newEffect.type == null) {
                                return;
                            }

                            event.stopPropagation();

                            $scope.effect = newEffect;
                            await effectTypeUpdated();
                        });

                        $scope.effectTypeChanged = async (effectType) => {
                            if ($scope.effect && $scope.effect.type === effectType.id) {
                                return;
                            }

                            const currentId = $scope.effect.id;
                            $scope.effect = {
                                id: currentId,
                                type: effectType.id
                            };

                            await effectTypeUpdated();
                        };

                        $scope.openModals = utilityService.getSlidingModalNamesAndIds();
                        $scope.closeToModal = utilityService.closeToModalId;

                        $scope.openOutputsModal = function() {
                            utilityService.showModal({
                                component: "viewEffectOutputsModal",
                                backdrop: false,
                                size: "md",
                                resolveObj: {
                                    effectDefinition: () => $scope.effectDefinition.definition,
                                    effect: () => $scope.effect
                                },
                                closeCallback: (resp) => {
                                    if (resp == null) {
                                        return;
                                    }
                                    const { outputNames } = resp;

                                    if (!$scope.effect) {
                                        $scope.effect = {};
                                    }

                                    $scope.effect.outputNames = outputNames;
                                }
                            });
                        };

                        $scope.openNewEffectModal = function() {
                            utilityService.showModal({
                                component: "addNewEffectModal",
                                breadcrumbName: "新しい演出を選択",
                                backdrop: true,
                                windowClass: "no-padding-modal",
                                resolveObj: {
                                    trigger: () => triggerType,
                                    triggerMeta: () => triggerMeta,
                                    selectedEffectTypeId: () => $scope.effect && $scope.effect.type
                                },
                                closeCallback: async (resp) => {
                                    if (resp == null) {
                                        return;
                                    }
                                    const { selectedEffectDef } = resp;

                                    await $scope.effectTypeChanged(selectedEffectDef);
                                }
                            });
                        };

                        async function validateEffect() {

                            if ($scope.effect.type === "Nothing") {
                                ngToast.create("演出の種類を選択してください。");
                                return false;
                            }

                            // validate options
                            const errors = $scope.effectDefinition.optionsValidator(
                                $scope.effect,
                                $scope
                            );

                            if (errors != null && errors.length > 0) {
                                for (const error of errors) {
                                    ngToast.create(error);
                                }
                                return false;
                            }

                            const { triggerType, triggerMeta } = $scope;
                            try {
                                const variableErrors = await backendCommunicator.fireEventAsync("variables:validate-variables", {
                                    data: $scope.effect,
                                    trigger: {
                                        type: triggerType,
                                        id: triggerMeta && triggerMeta.triggerId
                                    }
                                });

                                if (variableErrors && variableErrors.length > 0) {
                                    const firstError = variableErrors[0];

                                    const errorDetails = [];

                                    if (firstError.varname) {
                                        errorDetails.push({
                                            title: "変数",
                                            message: `$${firstError.varname}`
                                        });
                                    }

                                    if (firstError.message) {
                                        errorDetails.push({
                                            title: "エラー",
                                            message: firstError.message
                                        });
                                    }

                                    if (firstError.index > -1) {
                                        errorDetails.push({
                                            title: "引数インデックス",
                                            message: firstError.index
                                        });
                                    }

                                    if (firstError.character) {
                                        errorDetails.push({
                                            title: "文字",
                                            message: `"${firstError.character}"`
                                        });
                                    }

                                    if (firstError.position) {
                                        errorDetails.push({
                                            title: "文字位置",
                                            message: firstError.position
                                        });
                                    }

                                    if (firstError.rawText) {
                                        errorDetails.push({
                                            title: "元テキスト",
                                            message: `"${firstError.rawText}"`
                                        });
                                    }

                                    if (firstError.dataField) {
                                        errorDetails.push({
                                            title: "UIフィールド",
                                            message: firstError.dataField
                                        });
                                    }

                                    service.showErrorDetailModal("置換変数のエラー", errorDetails);
                                    return false;
                                }
                            } catch (err) {
                                logger.warn("Error while validating variables.", err);
                            }

                            // validate varialbes
                            return true;
                        }


                        $scope.saveAll = async function() {
                            const valid = await validateEffect();
                            if (!valid) {
                                return;
                            }
                            utilityService.saveAllSlidingModals();
                        };


                        $scope.save = async function() {

                            const valid = await validateEffect();

                            if (!valid) {
                                return;
                            }

                            // clear any toasts
                            ngToast.dismiss();

                            $uibModalInstance.close({
                                action: $scope.isAddMode ? "add" : "update",
                                effect: $scope.effect,
                                index: index
                            });
                        };

                        $scope.copy = function() {
                            objectCopyHelper.copyEffects([$scope.effect]);
                        };

                        $scope.getLabelButtonTextForLabel = function(labelModel) {
                            if (labelModel == null || labelModel.length === 0) {
                                return "ラベルを追加";
                            }
                            return "ラベルを編集";
                        };

                        $scope.editLabel = () => {
                            const label = $scope.effect.effectLabel;
                            utilityService.openGetInputModal(
                                {
                                    model: label,
                                    label: $scope.getLabelButtonTextForLabel(label),
                                    saveText: "ラベルを保存"
                                },
                                (newLabel) => {
                                    if (newLabel == null || newLabel.length === 0) {
                                        $scope.effect.effectLabel = null;
                                    } else {
                                        $scope.effect.effectLabel = newLabel;
                                    }
                                });
                        };

                        $scope.defaultLabel = null;

                        $scope.isUsingDefaultLabel = () => {
                            return (
                                !$scope.effect.effectLabel?.length && !!$scope.defaultLabel?.length && !$scope.isAddMode
                            );
                        };

                        $scope.getEffectLabel = () => {
                            if ($scope.effect.effectLabel?.length) {
                                return $scope.effect.effectLabel;
                            }

                            if ($scope.effect?.id && settingsService.getSetting("DefaultEffectLabelsEnabled")) {
                                if (isNew) {
                                    return "[未設定 - 既定のラベルを使用]";
                                }

                                if ($scope.defaultLabel != null) {
                                    return $scope.defaultLabel;
                                }
                            }
                            return;
                        };

                        async function getDefaultLabel() {
                            if (!$scope.effectDefinition) {
                                return;
                            }

                            if (!$scope.effectDefinition?.getDefaultLabel) {
                                return;
                            }

                            return Promise.resolve(
                                $injector.invoke(
                                    $scope.effectDefinition.getDefaultLabel,
                                    {},
                                    {
                                        effect: $scope.effect
                                    }
                                )
                            ).catch(() => {
                                return null;
                            });
                        }

                        function updateDefaultLabels() {
                            $q.when(getDefaultLabel()).then((label) => {
                                $scope.defaultLabel = label;
                            });
                        }

                        $scope.$watch("effect", () => {
                            updateDefaultLabels();
                        }, true);

                        $scope.paste = async () => {
                            if ($scope.hasCopiedEffect()) {
                                $scope.effect = (await objectCopyHelper.getCopiedEffects(triggerType, triggerMeta))[0];
                                await effectTypeUpdated();
                            }
                        };

                        $scope.hasCopiedEffect = function() {
                            return (
                                objectCopyHelper.hasCopiedEffects() &&
                                objectCopyHelper.copiedEffectsCount() < 2
                            );
                        };

                        $scope.runEffect = function() {
                            backendCommunicator.send('runEffectsManually', { effects: { list: [$scope.effect] } });
                        };

                        $scope.delete = function() {
                            $uibModalInstance.close({
                                action: "delete",
                                effect: $scope.effect,
                                index: index
                            });
                        };

                        $scope.dismiss = function() {
                            $uibModalInstance.dismiss();
                        };
                    },
                    resolveObj: {
                        effect: () => {
                            return effect;
                        },
                        triggerType: () => {
                            return triggerType;
                        },
                        triggerMeta: () => {
                            return triggerMeta;
                        },
                        index: () => {
                            return index;
                        }
                    },
                    closeCallback: closeCallback
                };

                modalService.showModal(showEditEffectContext);
            };

            return service;
        });
}());